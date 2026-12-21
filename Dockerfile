# ==========================================
# 1. Etapa de compilación de frontend (Vite + React)
# ==========================================
FROM node:22-alpine AS node-builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY resources ./resources
COPY vite.config.js ./
# Si tu vite.config.js o tailwind usan estos archivos, los copiamos también:
COPY tailwind.config.js* postcss.config.js* jsconfig.json* ./

# Evita que Laravel use el servidor dev de Vite si quedó el archivo public/hot
RUN rm -f public/hot && npm run build

# ==========================================
# 2. Etapa de dependencias PHP (Composer)
# ==========================================
FROM composer:2 AS vendor-builder

WORKDIR /app

COPY composer.json composer.lock ./
RUN composer install \
    --no-dev \
    --no-interaction \
    --no-plugins \
    --no-scripts \
    --prefer-dist \
    --optimize-autoloader

# ==========================================
# 3. Etapa final de producción (Nginx + PHP-FPM)
# ==========================================
FROM php:8.3-fpm-alpine

WORKDIR /var/www/html

# Instala Nginx, supervisor y extensiones PHP habituales para Laravel 12 + MySQL
RUN apk add --no-cache \
    nginx \
    supervisor \
    icu-dev \
    libzip-dev \
    oniguruma-dev \
    freetype-dev \
    libjpeg-turbo-dev \
    libpng-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j$(nproc) \
        pdo_mysql \
        mbstring \
        intl \
        zip \
        bcmath \
        gd \
        opcache

# Copia el código fuente de Laravel
COPY . .

# Sobrescribe vendor/ con las dependencias de producción
COPY --from=vendor-builder /app/vendor ./vendor

# Copia los assets compilados por Vite (public/build)
COPY --from=node-builder /app/public/build ./public/build

# Asegura que no exista public/hot en producción
RUN rm -f public/hot

# Configura Nginx para servir desde /var/www/html/public
RUN mkdir -p /run/nginx /etc/supervisor.d
COPY <<'EOF' /etc/nginx/http.d/default.conf
server {
    listen 80;
    server_name _;
    root /var/www/html/public;

    index index.php index.html;
    charset utf-8;

    # Aumenta límite de subida si manejas comprobantes o imágenes
    client_max_body_size 16M;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location = /favicon.ico { access_log off; log_not_found off; }
    location = /robots.txt  { access_log off; log_not_found off; }

    location ~ \.php$ {
        fastcgi_pass 127.0.0.1:9000;
        fastcgi_index index.php;
        include fastcgi_params;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        fastcgi_param PATH_INFO $fastcgi_path_info;
    }

    location ~ /\.(?!well-known).* {
        deny all;
    }
}
EOF

# Configura Supervisor para levantar PHP-FPM y Nginx en el mismo contenedor
COPY <<'EOF' /etc/supervisor.d/laravel.ini
[supervisord]
nodaemon=true
logfile=/dev/stdout
logfile_maxbytes=0
pidfile=/run/supervisord.pid

[program:php-fpm]
command=/usr/local/sbin/php-fpm -F
stdout_logfile=/dev/stdout
stdout_logfile_maxbytes=0
stderr_logfile=/dev/stderr
stderr_logfile_maxbytes=0
autorestart=true

[program:nginx]
command=/usr/sbin/nginx -g "daemon off;"
stdout_logfile=/dev/stdout
stdout_logfile_maxbytes=0
stderr_logfile=/dev/stderr
stderr_logfile_maxbytes=0
autorestart=true
EOF

# Script de arranque: permisos, enlace de storage, migraciones y cachés de Laravel
COPY <<'EOF' /usr/local/bin/start-app.sh
#!/bin/sh
set -e

mkdir -p /var/www/html/storage/framework/{sessions,views,cache} \
         /var/www/html/storage/logs \
         /var/www/html/bootstrap/cache

chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache
chmod -R 775 /var/www/html/storage /var/www/html/bootstrap/cache

php artisan storage:link --force || true

# Ejecuta migraciones si la base de datos ya está disponible
if [ -n "$DB_HOST" ]; then
    php artisan migrate --force || true
fi

php artisan config:clear
php artisan route:clear
php artisan view:clear
php artisan config:cache
php artisan route:cache
php artisan view:cache

exec /usr/bin/supervisord -c /etc/supervisord.conf
EOF

RUN chmod +x /usr/local/bin/start-app.sh

EXPOSE 80

CMD ["/usr/local/bin/start-app.sh"]

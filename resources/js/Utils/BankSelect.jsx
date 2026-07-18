import React from 'react';
import { useTranslation } from "../TranslationContext"; // Ajusta la ruta a tu contexto

// Los datos viven aquí adentro para que no tengas que importar nada más
const BANK_DATA = [
    // {
    //     group: "Digital wallets",
    //     banks: [
    //         { value: "Paypal", label: "Paypal" },
    //         { value: "Binance", label: "Binance" },
    //     ],
    // },
    {
        group: "National banks",
        banks: [
            { value: "0001", label: "0001 - Banco Central de Venezuela" },
            { value: "0102", label: "0102 - Banco de Venezuela" },
            { value: "0104", label: "0104 - Banco Venezolano de Crédito" },
            { value: "0105", label: "0105 - Banco Mercantil" },
            { value: "0108", label: "0108 - Banco Provincial" },
            { value: "0114", label: "0114 - Bancaribe" },
            { value: "0115", label: "0115 - Banco Exterior" },
            { value: "0128", label: "0128 - Banco Caroní" },
            { value: "0134", label: "0134 - Banesco" },
            { value: "0137", label: "0137 - Banco Sofitasa" },
            { value: "0138", label: "0138 - Banco Plaza" },
            { value: "0146", label: "0146 - Bangente" },
            { value: "0151", label: "0151 - BFC Banco Fondo Común" },
            { value: "0156", label: "0156 - 100% Banco" },
            { value: "0157", label: "0157 - Delsur" },
            { value: "0163", label: "0163 - Banco del Tesoro" },
            { value: "0166", label: "0166 - Banco Agrícola de Venezuela" },
            { value: "0168", label: "0168 - Bancrecer" },
            { value: "0169", label: "0169 - Mi Banco" },
            { value: "0171", label: "0171 - Banco Activo" },
            { value: "0172", label: "0172 - Bancamiga" },
            { value: "0174", label: "0174 - Banplus" },
            { value: "0175", label: "0175 - Bicentenario / BDT" },
            { value: "0177", label: "0177 - BANFANB" },
            { value: "0191", label: "0191 - BNC Banco Nacional de Crédito" },
        ],
    },
];

const BankSelect = ({ value, onChange, name = "bankName" }) => {
    const { t } = useTranslation();

    return (
        <select
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white transition-all text-gray-700 font-medium cursor-pointer"
            name={name}
            value={value}
            onChange={onChange}
            required
        >
            <option value="" disabled>{t("Select an entity...")}</option>

            {BANK_DATA.map((group) => (
                <optgroup
                    key={group.group}
                    label={t(group.group)}
                    className={group.group === "Digital wallets" ? "font-bold text-blue-800 bg-gray-50" : "font-bold text-blue-600 bg-gray-50"}
                >
                    {group.banks.map((bank) => (
                        <option key={bank.value} value={bank.label} className="text-gray-700 font-normal">
                            {bank.label}
                        </option>
                    ))}
                </optgroup>
            ))}
        </select>
    );
};

export default BankSelect;

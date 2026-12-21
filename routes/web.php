<?php

use App\Http\Controllers\ProfileController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\SocialiteController;
use App\Http\Controllers\Wallet\WalletController;
use App\Http\Controllers\Roullete\LotteriesController;
use App\Http\Controllers\Roullete\AnimalsController;
use App\Http\Controllers\Roullete\DrawsController;
use App\Http\Controllers\Roullete\BetsController;
use App\Http\Controllers\Roullete\MyBetsController;
use App\Http\Controllers\Roullete\ResultsController;
use App\Http\Controllers\Api\ExchangeRateController;
use App\Http\Controllers\Cashier\DepositsController;
use App\Http\Controllers\Cashier\WithdrawalsController;
use App\Http\Controllers\Cashier\BanksController;
use App\Http\Controllers\Notification\NotificationsController;
use App\Http\Controllers\Dashboard\DashboardsController;
use App\Http\Controllers\Box\CashRegisterController;
use App\Http\Controllers\Operators\OperatorController;
use App\Http\Controllers\Operators\OperatorTransactionController;
use App\Http\Controllers\PrinterController;
use App\Http\Controllers\BetMonitoringController;
use App\Http\Controllers\AnimalAdmissionController;
use App\Http\Controllers\DownloadImagesController;
use App\Http\Controllers\NotificationsExternalController;
use App\Http\Controllers\Triples\TripleLotteryController;
use App\Http\Controllers\Triples\TripleResultController;
use App\Http\Controllers\ConfigurationBetsCombinationController;
use App\Http\Controllers\TicketLogoController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;


Route::get('/', function () {
    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
        'laravelVersion' => Application::VERSION,
        'phpVersion' => PHP_VERSION,
    ]);
});

// SOCIAL LOGIN
Route::get('auth/{provider}/redirect', [SocialiteController::class, 'redirectToProvider']);
Route::get('auth/{provider}/callback', [SocialiteController::class, 'handleProviderCallback']);

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', function () {
        return Inertia::render('Dashboard');
    })->name('dashboard');

    Route::get('/dashboard-lock', function () {
        return Inertia::render('Dashboard/LockScreen');
    })->name('dashboard-lock');

    Route::get('/operators-manager', function () {
        return Inertia::render('Operators/OperatorsManager');
    })->name('operators-manager');


    Route::get('/box', function () {
        // return Inertia::render('Box/CashRegisterStatus');
        return Inertia::render('Box/CashRegisterManager');
    })->name('box');

    Route::get('/monitor', function () {
        return Inertia::render('Monitor/Monitor');
    })->name('monitor');

    Route::get('/manager/animals', function () {
        return Inertia::render('ManagerAnimals/ManagerAnimals');
    })->name('manager/animals');

    Route::get('/tickets', function () {
        return Inertia::render('Tickets/TicketManagerDashboard');
    })->name('tickets');

    // Route::get('/deposit', function () {
    //     return Inertia::render('Deposit/Deposit');
    // })->name('deposit');

    // Route::get('/withdrawal', function () {
    //     return Inertia::render('Withdrawal/Withdrawal');
    // })->name('withdrawal');

    Route::get('/configuration', function () {
        return Inertia::render('Tickets/UploadLogo');
    })->name('configuration');

    Route::get('/room', function () {
        return Inertia::render('Room/Room');
    })->name('room');

    Route::get('/triples', function () {
        return Inertia::render('Triples/Triples');
    })->name('triples');

    Route::get('/triples-dashboard', function () {
        return Inertia::render('Triples/TicketManagerDashboardTriples');
    })->name('triples-dashboard');

    Route::get('/triples-results', function () {
        return Inertia::render('Triples/TripleResultsDashboard');
    })->name('triples-results');

    Route::get('/thegoldcombination', function () {
        return Inertia::render('Room/TheGoldCombination/TheGoldCombination');
    })->name('thegoldcombination');

    Route::get('/bets-config-manager', function () {
        return Inertia::render('Room/TheGoldCombination/BetsConfigManager');
    })->name('bets-config-manager');

    Route::get('/parlay', function () {
        return Inertia::render('Room/Parlay/Parlay');
    })->name('parlay');

    Route::get('/results', function () {
        return Inertia::render('Results/Results');
    })->name('results');

    Route::get('/plays', function () {
        return Inertia::render('Plays/Plays');
    })->name('plays');

    Route::get('/notebook', function () {
        return Inertia::render('Notebook/Notebook');
    })->name('notebook');

    Route::get('/alarms', function () {
        return Inertia::render('Alarms/Alarms');
    })->name('alarms');

    Route::get('/notifications', function () {
        return Inertia::render('Notifications/Notifications');
    })->name('notifications');

    Route::get('/faq', function () {
        return Inertia::render('FAQ/FAQ');
    })->name('faq');

    // Route::get('/box-simulator', function () {
    //     return Inertia::render('Box/CashRegisterManager');
    // })->name('box-simulator');

    Route::get('/help', function () {
        return Inertia::render('Help/Help');
    })->name('help');

    Route::get('/image-user', function () {
        return Inertia::render('Profile/Partials/UploadImgUser');
    })->name('image-user');
});
/*Notificaciones a telegram*/
Route::get('/notification/telegram-send', [NotificationsExternalController::class, 'sendAlertTelegram']);

Route::middleware('auth')->group(function () {
    // Route::get('/share', [AuthenticatedSessionController::class, 'share'])->name('share');
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
    Route::post('/change-language', [ProfileController::class, 'changeLang']);
    Route::get('/load-language', [ProfileController::class, 'loadLang']);
    /* Balance user*/
    Route::get('/wallet/get-balance', [WalletController::class, 'getBalance']);
    /* End balance user*/
    Route::post('/upload-logo', [ProfileController::class, 'uploadLogo']);
    /*get official rate*/
    Route::get('/rate-change', [ExchangeRateController::class, 'index']);

    /* Deposit */
    Route::get('/deposit/history', [DepositsController::class, 'history']);
    Route::post('/deposit/add', [DepositsController::class, 'add']);
    /* End Deposit */

    /* Withdrawal */
    Route::get('/Withdrawal/history', [WithdrawalsController::class, 'history']);
    Route::post('/Withdrawal/add', [WithdrawalsController::class, 'add']);
    Route::get('/Withdrawal/accounts', [WithdrawalsController::class, 'getAccount']);
    Route::post('/Withdrawal/withdrawal-to-account', [WithdrawalsController::class, 'withdrawalToAccount']);
    Route::post('/Withdrawal/accounts', [WithdrawalsController::class, 'addAccount']);
    Route::delete('/Withdrawal/accounts/{id}', [WithdrawalsController::class, 'deleteAccount']);
    /* End Deposit */

    /*Account bank receive*/
    Route::get('/Bank/accounts', [BanksController::class, 'getAccountBank']);

    /* Game-room */
    Route::get('/roullete/list', [AnimalsController::class, 'listAnimal']);
    Route::get('/roullete/listdraw', [DrawsController::class, 'listDraw']);
    Route::get('/roullete/listlottery', [LotteriesController::class, 'listLottery']);
    Route::put('/roullete/update-lottery/{id}', [LotteriesController::class, 'updateLottery']);

    Route::get('/roullete/listbetstemp', [BetsController::class, 'listBetsTemp']);
    Route::post('/roullete/change-draw', [BetsController::class, 'changeDraw']);
    Route::post('/roullete/add-bet-temp', [BetsController::class, 'addBetTemp']);
    Route::post('/roullete/save-bet', [BetsController::class, 'saveBet']);
    Route::post('/roullete/save-bet-combination', [BetsController::class, 'saveBetCombination']);
    Route::post('/roullete/remove-number', [BetsController::class, 'removeNumber']);
    Route::delete('/roullete/remove-lottery-all/{id}', [BetsController::class, 'removeLotteryAll']);
    Route::post('/roullete/add-bet-combination-temp', [BetsController::class, 'addBetCombinationTemp']);
    Route::get('/roullete/list-bets-combination-temp', [BetsController::class, 'listBetsCombinationTemp']);
    Route::post('/roullete/remove-number-combination', [BetsController::class, 'removeNumberCombination']);
    Route::delete('/roullete/remove-lottery-all-combination/{id}', [BetsController::class, 'removeLotteryAllCombination']);

    Route::get('/roullete/animals/results', [ResultsController::class, 'resultAnimals']);
    Route::get('/roullete/my-bets', [MybetsController::class, 'getMyBets']);
    Route::get('/roullete/view-ticket', [MybetsController::class, 'viewTicket']);
    Route::get('/roullete/copy-ticket', [MybetsController::class, 'copyTicket']);
    Route::get('/roullete/view-ticket-temp', [MybetsController::class, 'viewTicketTemp']);
    Route::get('/roullete/view-ticket-combination-temp', [MybetsController::class, 'viewTicketCombinationTemp']);
    Route::post('/roullete/pay-ticket', [BetsController::class, 'payTicket']);
    Route::post('/roullete/cancel-bet', [BetsController::class, 'cancelBet']);
    /* End game-end*/

    /*Notifications*/
    Route::get('/notification', [NotificationsController::class, 'getNotifications']);
    Route::patch('/read-notification', [NotificationsController::class, 'readNotification']);
    Route::patch('/read-notifications-all', [NotificationsController::class, 'readNotificationAll']);
    Route::patch('/clear-notification', [NotificationsController::class, 'clearNotification']);
    Route::patch('/clear-notifications-all', [NotificationsController::class, 'clearNotificationAll']);

    /*Dashboards*/
    Route::get('/dashboard/data', [DashboardsController::class, 'getDashboard']);
    Route::get('/today-bets', [DashboardsController::class, 'getBetsOfDay']);
    Route::post('/dashboard/info', [DashboardsController::class, 'toggleInfo']);

    /*Monitor de animalitos*/
    Route::get('/monitor/data', [BetMonitoringController::class, 'getMostPlayedNumbers']);
    Route::get('/manager-animals/list', [AnimalAdmissionController::class, 'getActiveLotteries']);
    Route::get('/manager-animals', [AnimalAdmissionController::class, 'getLotteryAnimals']);
    Route::put('/manager-animals/animal-toggle', [AnimalAdmissionController::class, 'setUserActivation']);


    /*Printer*/
    Route::post('/printer', [PrinterController::class, 'generateTicket']);

    /*Box and operators*/
    Route::get('/box/operators', [CashRegisterController::class, 'getOperators']);
    Route::get('/box/status', [CashRegisterController::class, 'currentStatus']);
    Route::post('/box/open', [CashRegisterController::class, 'open']);
    Route::post('/box/close', [CashRegisterController::class, 'close']);
    Route::get('/operator/active-sales', [OperatorTransactionController::class, 'getActiveOperatorSales']);
    Route::post('/operator/transactions', [OperatorTransactionController::class, 'store']);
    Route::get('/operators', [OperatorController::class, 'index']);
    Route::post('/operators', [OperatorController::class, 'store']);
    Route::put('/operators/{id}', [OperatorController::class, 'update']);
    Route::delete('/operators/{id}', [OperatorController::class, 'destroy']);

    // Endpoints faltantes requeridos por el componente
    // Route::get('/operator/active-sales', [CashRegisterController::class, 'activeSales']);
    Route::get('/box/shifts', [CashRegisterController::class, 'shifts']);
    Route::post('/box/shifts/{id}/approve', [CashRegisterController::class, 'approveShift']);

    /*Descargar magenes de loterias*/
    Route::get('/images/download', [DownloadImagesController::class, 'downloadAnimalImages']);
    /*Transformar logo de ticket*/
    Route::post('/ticket/centrar-logo', [TicketLogoController::class, 'centrarLogo']);
    Route::post('/ticket/save-header', [TicketLogoController::class, 'saveHeader']);

    /*Triples*/
    Route::middleware('auth:sanctum')->prefix('triple-lotteries')->group(function () {
        Route::get('/', [TripleLotteryController::class, 'index']);
        Route::get('/daily-summary', [TripleLotteryController::class, 'getDailySummary']);
        Route::post('/tickets', [TripleLotteryController::class, 'storeTicket']);

        // Rutas de gestión de Tickets
        Route::post('/tickets/search', [TripleLotteryController::class, 'searchTicket']);
        Route::patch('/tickets/{id}/cancel', [TripleLotteryController::class, 'cancelTicket']);
        Route::patch('/tickets/{id}/pay', [TripleLotteryController::class, 'markAsPaid']);
        Route::get('/preview-ticket', [TripleLotteryController::class, 'viewTicket']);
        Route::get('/preview-ticket-temp', [TripleLotteryController::class, 'viewTicketTemp']);

        // Ruta de resultados
        // Obtener resultados agrupados por lotería (soporta filtro por fecha ?date=YYYY-MM-DD)
        Route::get('/results', [TripleResultController::class, 'getResults']);
        // Obtener resultados de una lotería específica
        Route::get('/results/{lotteryName}', [TripleResultController::class, 'getByLottery']);

        Route::get('/my-bets', [TripleLotteryController::class, 'myBetsGet']);
    });

    /*Configuracion de parametro en las apuestas combinadas*/
    Route::apiResource('bets-config', ConfigurationBetsCombinationController::class)->only(['index', 'show', 'update']);

});


require __DIR__ . '/auth.php';

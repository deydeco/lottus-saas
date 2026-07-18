<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\BcvScraperService;
use Illuminate\Http\JsonResponse;

class ExchangeRateController extends Controller
{
    public function index(BcvScraperService $scraper): JsonResponse
    {
        $data = $scraper->getExchangeRates();
        return response()->json($data);
    }
}

<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class BankSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $now = Carbon::now();

        $banks = [
            [
                'bank_name' => 'Binance',
                'type_account' => 'Wallet',
                'account_number' => null,
                'phone' => '+584148796899',
                'email' => 'deydeco@gmail.com',
                'titular' => 'Dey Rodriguez',
                'identification' => 'V-17046042',
                'mobile_payment' => 0,
                'status' => 1,
                'observation' => '',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'bank_name' => 'Paypal',
                'type_account' => 'Wallet',
                'account_number' => null,
                'phone' => '+584148796899',
                'email' => 'deydeco@gmail.com',
                'titular' => 'Dey Rodriguez',
                'identification' => 'V-17046042',
                'mobile_payment' => 0,
                'status' => 1,
                'observation' => '',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'bank_name' => '0105 - Banco Mercantil',
                'type_account' => 'Checking',
                'account_number' => '01050064811064534848',
                'phone' => '+584163820100',
                'email' => 'deydeco@gmail.com',
                'titular' => 'Dey Rodriguez',
                'identification' => '',
                'mobile_payment' => 1,
                'status' => 1,
                'observation' => '',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'bank_name' => '0191 - BNC Banco Nacional de Crédito',
                'type_account' => 'Checking',
                'account_number' => '01910129152100087226',
                'phone' => '+584163820100',
                'email' => 'deydeco@gmail.com',
                'titular' => 'Dey Rodriguez',
                'identification' => 'V-17046042',
                'mobile_payment' => 1,
                'status' => 1,
                'observation' => '',
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ];

        DB::table('banks')->insert($banks);
    }
}

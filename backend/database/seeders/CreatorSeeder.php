<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class CreatorSeeder extends Seeder
{
    public function run(): void
    {
        $creator = new User([
            'name' => 'Creator Studio',
            'email' => 'creator@flipplay.test',
            'password' => 'password',
        ]);
        //1
        $creator->role = 'creator';
        $creator->save();
    }
}

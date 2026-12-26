<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        // Akun dan media contoh hanya dipakai oleh automated test.
        $seeders = app()->environment('testing')
            ? [UserSeeder::class, CreatorSeeder::class, MediaSeeder::class]
            : [CatalogSeeder::class];

        $this->call($seeders);
    }
}

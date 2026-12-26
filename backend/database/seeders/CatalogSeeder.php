<?php

namespace Database\Seeders;

use App\Models\Media;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

/** Mengisi katalog dengan film dan anime asli dari TMDB. */
class CatalogSeeder extends Seeder
{
    private const API_URL = 'https://api.themoviedb.org/3';
    private const IMAGE_URL = 'https://image.tmdb.org/t/p/w500';
    private const ITEM_LIMIT = 10;

    public function run(): void
    {
        $creator = $this->resolveCreator();

        foreach ($this->discover('movie') as $item) {
            $this->importItem('movie', $item['id'], $creator);
        }

        // Anime = serial bergenre animasi (16) berbahasa asli Jepang.
        foreach ($this->discover('tv', ['with_genres' => 16, 'with_original_language' => 'ja']) as $item) {
            $this->importItem('tv', $item['id'], $creator);
        }
    }

    private function client(): PendingRequest
    {
        $token = env('TMDB_TOKEN') ?: throw new RuntimeException('Isi TMDB_TOKEN di .env.');

        return Http::withToken($token)->connectTimeout(30)->timeout(60)->retry(3, 2000);
    }

    private function discover(string $source, array $filters = []): array
    {
        $results = $this->client()
            ->get(self::API_URL . "/discover/{$source}", $filters + ['sort_by' => 'popularity.desc', 'include_adult' => 'false'])
            ->throw()
            ->json('results', []);

        return array_slice($results, 0, self::ITEM_LIMIT);
    }

    private function importItem(string $source, int $id, User $creator): void
    {
        $detail = $this->client()
            ->get(self::API_URL . "/{$source}/{$id}", ['append_to_response' => 'credits'])
            ->throw()
            ->json();

        $isMovie = $source === 'movie';
        $releaseDate = $detail[$isMovie ? 'release_date' : 'first_air_date'] ?? null;

        if (empty($detail['poster_path']) || empty($releaseDate)) {
            return;
        }

        Media::updateOrCreate(['title' => $detail[$isMovie ? 'title' : 'name']], [
            'type' => $isMovie ? 'movie' : 'anime',
            'genre' => collect($detail['genres'])->pluck('name')->take(2)->implode(', '),
            'rating' => round($detail['vote_average'], 1),
            'release_year' => (int) substr($releaseDate, 0, 4),
            'duration_minutes' => $isMovie ? ($detail['runtime'] ?: null) : null,
            'director' => $isMovie ? $this->findDirector($detail) : null,
            'total_episodes' => $isMovie ? null : $detail['number_of_episodes'],
            'studio' => $isMovie ? null : ($detail['production_companies'][0]['name'] ?? null),
            'file_path' => $this->downloadPoster($source, $id, $detail['poster_path']),
            'user_id' => $creator->id,
        ]);
    }

    private function findDirector(array $detail): ?string
    {
        return collect($detail['credits']['crew'] ?? [])->firstWhere('job', 'Director')['name'] ?? null;
    }

    private function downloadPoster(string $source, int $id, string $posterPath): string
    {
        $path = "covers/{$source}-{$id}.jpg";
        $image = Http::timeout(60)->retry(3, 2000)->get(self::IMAGE_URL . $posterPath)->throw();

        Storage::disk('public')->put($path, $image->body());

        return $path;
    }

    private function resolveCreator(): User
    {
        $email = env('CATALOG_CREATOR_EMAIL');
        $password = env('CATALOG_CREATOR_PASSWORD');

        if (! $email || ! $password) {
            throw new RuntimeException('Isi CATALOG_CREATOR_EMAIL dan CATALOG_CREATOR_PASSWORD di .env.');
        }

        $creator = User::firstOrNew(['email' => $email]);

        if (! $creator->exists) {
            $creator->fill(['name' => 'FlipPlay Studio', 'password' => $password]);
            $creator->role = 'creator';
            $creator->save();
        }

        return $creator;
    }
}
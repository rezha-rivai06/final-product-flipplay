<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class FlipPlayModul5ApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_register_defaults_to_user_role_even_if_role_injected_and_jwt_flow_works(): void
    {
        $registerResponse = $this->postJson('/api/auth/register', [
            'name' => 'New User',
            'email' => 'newuser@flipplay.test',
            'password' => 'secret123',
            'role' => 'creator',
        ]);

        $registerResponse->assertCreated()
            ->assertJsonPath('user.role', 'user');

        $this->assertDatabaseHas('users', [
            'email' => 'newuser@flipplay.test',
            'role' => 'user',
        ]);

        $this->get('/api/auth/me')
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Unauthenticated.');

        $loginResponse = $this->postJson('/api/auth/login', [
            'email' => 'newuser@flipplay.test',
            'password' => 'secret123',
        ]);

        $loginResponse->assertOk()
            ->assertJsonStructure(['message', 'user', 'token']);

        $token = $loginResponse->json('token');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', 'newuser@flipplay.test');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/auth/logout')
            ->assertOk();

        auth('api')->forgetUser();

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/auth/me')
            ->assertUnauthorized();
    }

    public function test_role_middleware_blocks_user_403_and_allows_creator_crud_with_file_upload(): void
    {
        Storage::fake('public');

        $regularUser = User::where('email', 'alice@flipplay.test')->firstOrFail();
        $userToken = auth('api')->login($regularUser);

        $this->withHeader('Authorization', "Bearer {$userToken}")
            ->getJson('/api/creator/media')
            ->assertForbidden()
            ->assertJsonPath('message', 'Forbidden');

        auth('api')->forgetUser();

        $creator = User::where('email', 'creator@flipplay.test')->firstOrFail();
        $creatorToken = auth('api')->login($creator);

        $cover = UploadedFile::fake()->image('inception.jpg');

        $createResponse = $this->withHeader('Authorization', "Bearer {$creatorToken}")
            ->post('/api/creator/media', [
                'title' => 'Inception',
                'type' => 'movie',
                'genre' => 'Sci-Fi, Action',
                'rating' => 8.8,
                'release_year' => 2010,
                'duration_minutes' => 148,
                'director' => 'Christopher Nolan',
                'file_path' => $cover,
            ], ['Accept' => 'application/json']);

        $createResponse->assertCreated()
            ->assertJsonPath('data.title', 'Inception')
            ->assertJsonPath('data.creator.role', 'creator');

        $mediaId = $createResponse->json('data.id');
        $storedPath = $createResponse->json('data.file_path');

        $this->assertStringContainsString('/storage/media/', $createResponse->json('data.file_url'));
        Storage::disk('public')->assertExists($storedPath);

        $newCover = UploadedFile::fake()->image('inception-v2.png');

        $updateResponse = $this->withHeader('Authorization', "Bearer {$creatorToken}")
            ->post("/api/creator/media/{$mediaId}", [
                '_method' => 'PATCH',
                'rating' => 9.0,
                'file_path' => $newCover,
            ], ['Accept' => 'application/json']);

        $updateResponse->assertOk()
            ->assertJsonPath('data.rating', 9);

        $updatedPath = $updateResponse->json('data.file_path');
        Storage::disk('public')->assertMissing($storedPath);
        Storage::disk('public')->assertExists($updatedPath);

        $this->withHeader('Authorization', "Bearer {$creatorToken}")
            ->deleteJson("/api/creator/media/{$mediaId}")
            ->assertOk();

        Storage::disk('public')->assertMissing($updatedPath);
    }

    public function test_public_media_routes_and_protected_collection_routes(): void
    {
        $this->getJson('/api/media')->assertOk()->assertJsonCount(4, 'data');
        $this->getJson('/api/media?search=Frieren')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/media/1')->assertOk();

        $bob = User::where('email', 'bob@flipplay.test')->firstOrFail();
        $spiritedAway = Media::where('title', 'Spirited Away')->firstOrFail();

        $this->postJson("/api/users/{$bob->id}/collection", ['media_id' => $spiritedAway->id])
            ->assertUnauthorized();

        $bobToken = auth('api')->login($bob);

        $this->withHeader('Authorization', "Bearer {$bobToken}")
            ->postJson("/api/users/{$bob->id}/collection", ['media_id' => $spiritedAway->id])
            ->assertCreated();

        $this->withHeader('Authorization', "Bearer {$bobToken}")
            ->postJson("/api/users/{$bob->id}/collection", ['media_id' => $spiritedAway->id])
            ->assertStatus(409);

        $this->withHeader('Authorization', "Bearer {$bobToken}")
            ->deleteJson("/api/users/{$bob->id}/collection/{$spiritedAway->id}")
            ->assertOk();
    }
}

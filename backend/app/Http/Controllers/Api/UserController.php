<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\User\AddToCollectionRequest;
use App\Http\Resources\UserResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class UserController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $users = User::with('media')->orderBy('id')->paginate(10);

        return UserResource::collection($users);
    }

    public function show(User $user): UserResource
    {
        abort_if((int) auth('api')->id() !== (int) $user->id, 403, 'Forbidden');

        return new UserResource($user->load('media'));
    }

    public function addToCollection(AddToCollectionRequest $request, User $user): JsonResponse
    {
        abort_if((int) auth('api')->id() !== (int) $user->id, 403, 'Forbidden');

        $mediaId = (int) $request->validated('media_id');

        if ($user->media()->where('media_id', $mediaId)->exists()) {
            return response()->json([
                'message' => 'Media sudah ada di koleksi pengguna',
            ], 409);
        }

        $user->media()->attach($mediaId);

        return response()->json([
            'message' => 'Media berhasil ditambahkan ke koleksi',
            'data' => new UserResource($user->load('media')),
        ], 201);
    }

    public function removeFromCollection(User $user, Media $media): JsonResponse
    {
        abort_if((int) auth('api')->id() !== (int) $user->id, 403, 'Forbidden');

        if (! $user->media()->where('media_id', $media->id)->exists()) {
            return response()->json([
                'message' => 'Media tidak ditemukan di koleksi pengguna ini',
            ], 404);
        }

        $user->media()->detach($media->id);

        return response()->json([
            'message' => 'Media berhasil dihapus dari koleksi',
            'data' => new UserResource($user->load('media')),
        ]);
    }
}

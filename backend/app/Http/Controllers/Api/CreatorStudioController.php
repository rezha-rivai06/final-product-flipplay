<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Media\StoreMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use App\Services\MediaStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CreatorStudioController extends Controller
{
    public function __construct(private readonly MediaStorageService $storageService)
    {
    }

    public function index(): AnonymousResourceCollection
    {
        $media = Media::with('creator')
            ->where('user_id', auth('api')->id())
            ->orderByDesc('id')
            ->paginate(10);

        return MediaResource::collection($media);
    }

    public function show(Media $media): MediaResource
    {
        abort_if((int) $media->user_id !== (int) auth('api')->id(), 403, 'Forbidden');

        return new MediaResource($media->load('creator'));
    }

    public function store(StoreMediaRequest $request): JsonResponse
    {
        $payload = $this->storageService->prepareMediaPayload($request, $request->validated());
        $payload['user_id'] = auth('api')->id();

        $media = Media::create($payload);

        return (new MediaResource($media->load('creator')))
            ->response()
            ->setStatusCode(201);
    }

    public function update(StoreMediaRequest $request, Media $media): MediaResource
    {
        abort_if((int) $media->user_id !== (int) auth('api')->id(), 403, 'Forbidden');

        $payload = $this->storageService->prepareMediaPayload(
            $request,
            $request->validated(),
            $media->file_path
        );

        $media->update($payload);

        return new MediaResource($media->fresh('creator'));
    }

    public function destroy(Media $media): JsonResponse
    {
        abort_if((int) $media->user_id !== (int) auth('api')->id(), 403, 'Forbidden');

        $this->storageService->deleteFile($media->file_path);
        $media->delete();

        return response()->json([
            'message' => 'Media berhasil dihapus dari Creator Studio',
        ]);
    }
}

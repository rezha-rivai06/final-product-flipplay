<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMediaProposalRequest;
use App\Models\Media;
use App\Models\MediaProposal;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class MediaProposalController extends Controller
{
    private const MAX_QUOTA = 3;

    public function index(): JsonResponse
    {
        $proposals = auth('api')->user()->mediaProposals()->latest('id')->get();

        return response()->json([
            'data' => $proposals,
            'used_quota' => $proposals->count(),
            'remaining_quota' => max(0, self::MAX_QUOTA - $proposals->count()),
            'max_quota' => self::MAX_QUOTA,
        ]);
    }

    public function store(StoreMediaProposalRequest $request): JsonResponse
    {
        $data = $request->validated();
        $title = mb_strtolower($data['title']);
        $isInCatalog = Media::whereRaw('LOWER(TRIM(title)) = ?', [$title])->exists();

        abort_if($isInCatalog, 409, 'Judul sudah tersedia di katalog.');

        $proposal = DB::transaction(function () use ($data) {
            // Kunci baris user agar request bersamaan tidak melewati kuota.
            $user = User::whereKey(auth('api')->id())->lockForUpdate()->firstOrFail();
            $isQuotaFull = $user->mediaProposals()->count() >= self::MAX_QUOTA;

            abort_if($isQuotaFull, 409, 'Kuota 3 usulan sudah penuh.');

            return $user->mediaProposals()->create($data);
        });

        return response()->json(['message' => 'Usulan terkirim.', 'data' => $proposal], 201);
    }

    public function destroy(MediaProposal $mediaProposal): JsonResponse
    {
        abort_if($mediaProposal->user_id !== (int) auth('api')->id(), 403, 'Forbidden');

        $mediaProposal->delete();

        return response()->json(['message' => 'Usulan dibatalkan.']);
    }
}

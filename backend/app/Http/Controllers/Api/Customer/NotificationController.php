<?php

namespace App\Http\Controllers\Api\Customer;

use App\Http\Controllers\Controller;
use App\Services\Customer\CustomerActivity;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    private function activity(Request $request)
    {
        return $request->user()->notifications()->where('type', CustomerActivity::TYPE);
    }

    private function unread(Request $request): int
    {
        return $this->activity($request)->whereNull('read_at')->count();
    }

    private function response(array $data)
    {
        return response()->json(['success' => true, 'data' => $data])
            ->header('Cache-Control', 'private, no-store');
    }

    public function count(Request $request)
    {
        return $this->response(['unread_count' => $this->unread($request)]);
    }

    public function index(Request $request)
    {
        $filters = $request->validate([
            'filter' => 'sometimes|in:all,unread',
            'page' => 'sometimes|integer|min:1|max:10000',
        ]);
        $query = $this->activity($request);
        if (($filters['filter'] ?? 'all') === 'unread') $query->whereNull('read_at');
        $page = $query->orderByDesc('created_at')->orderByDesc('id')->paginate(15);
        $items = $page->getCollection()->map(fn ($item) => [
            'id' => $item->id,
            'event' => $item->data['event'] ?? null,
            'subject_id' => (int) ($item->data['subject_id'] ?? 0),
            'read_at' => $item->read_at?->toISOString(),
            'created_at' => $item->created_at?->toISOString(),
        ])->values();
        return $this->response([
            'items' => $items,
            'unread_count' => $this->unread($request),
            'current_page' => $page->currentPage(),
            'last_page' => $page->lastPage(),
            'total' => $page->total(),
        ]);
    }

    public function read(Request $request, string $id)
    {
        $item = $this->activity($request)->whereKey($id)->firstOrFail();
        $this->activity($request)->whereKey($item->id)->whereNull('read_at')
            ->update(['read_at' => now()]);
        return $this->response(['unread_count' => $this->unread($request)]);
    }

    public function readAll(Request $request)
    {
        $this->activity($request)->whereNull('read_at')->update(['read_at' => now()]);
        return $this->response(['unread_count' => $this->unread($request)]);
    }
}

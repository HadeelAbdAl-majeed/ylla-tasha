<?php
namespace App\Http\Controllers\Api\Customer;
use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Services\Booking\BookingService;
use Illuminate\Http\Request;
class BookingController extends Controller
{
    public function __construct(private BookingService $service) {}
    private function query(Request $r) { return Booking::query()->where('user_id',$r->user()->id); }
    public function index(Request $r) { return response()->json(['success'=>true,'data'=>$this->query($r)->latest('id')->paginate(15)]); }
    public function show(Request $r,int $booking) { return response()->json(['success'=>true,'data'=>$this->query($r)->findOrFail($booking)]); }
    public function cancel(Request $r,int $booking) { $v=$r->validate(['reason'=>'nullable|string|max:1000']); return response()->json(['success'=>true,'data'=>$this->service->change($r->user(),$booking,'cancel',false,$v['reason']??null)]); }
    private function input(Request $r): array { return $r->validate(['availability_slot_id'=>'required|integer|min:1','quantity'=>'required|integer|min:1|max:1000','offer_id'=>'nullable|integer|min:1']); }
    public function preview(Request $r) { return response()->json(['success'=>true,'data'=>$this->service->quote($r->user(),$this->input($r))]); }
    public function store(Request $r) { return response()->json(['success'=>true,'data'=>$this->service->quote($r->user(),$this->input($r),true)],201); }
}
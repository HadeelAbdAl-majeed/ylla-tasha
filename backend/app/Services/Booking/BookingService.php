<?php
namespace App\Services\Booking;
use App\Models\{User,Business,Service,AvailabilitySlot,Booking,Offer,SubscriptionPlan};
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BookingService
{
    // A retried checkout key represents exactly one reservation for this customer.
    // The existing unique booking_number and customer row lock make it race-safe.
    private function checkoutNumber(User $actor, array $data): ?string
    {
        return isset($data['checkout_key'])
            ? 'YT-C'.Str::upper(substr(hash('sha256', $actor->id.':'.strtolower($data['checkout_key'])), 0, 32))
            : null;
    }

    private function checkoutFingerprint(array $values, AvailabilitySlot $slot): string
    {
        return hash('sha256', json_encode([
            $slot->service_id, $slot->id, $slot->starts_at->toISOString(), $slot->ends_at->toISOString(),
            $values['offer_id'], $values['quantity'], $values['unit_price'], $values['subtotal'], $values['discount_amount'],
            $values['total_amount'], $values['payment_type'], $values['deposit_amount'],
            $values['currency'], $values['cancellation_policy_snapshot'],
        ], JSON_THROW_ON_ERROR));
    }

    // Serialize writes with the owner catalog lock order.
    public function quote(User $customer,array $data,bool $create=false): array
    {
        return DB::transaction(function() use($customer,$data,$create){
            $slot=AvailabilitySlot::findOrFail($data['availability_slot_id']);
            $service=Service::findOrFail($slot->service_id);
            $business=Business::findOrFail($service->business_id);
            $users=User::whereIn('id',array_filter([$customer->id,$business->owner_id]))->orderBy('id')->lockForUpdate()->get()->keyBy('id');
            $actor=$users->get($customer->id);
            abort_unless($actor && $actor->status==='active' && $actor->role==='customer',403);
            $business=Business::lockForUpdate()->findOrFail($business->id);
            $service=Service::lockForUpdate()->findOrFail($service->id);
            $slot=AvailabilitySlot::lockForUpdate()->findOrFail($slot->id);
            $checkoutNumber=$create ? $this->checkoutNumber($actor,$data) : null;
            if ($checkoutNumber) {
                $existing=Booking::where('user_id',$actor->id)->where('booking_number',$checkoutNumber)->lockForUpdate()->first();
                if ($existing) {
                    abort_unless((int)$existing->availability_slot_id===(int)$data['availability_slot_id']
                        && (int)$existing->quantity===(int)$data['quantity']
                        && (int)($existing->offer_id??0)===(int)($data['offer_id']??0),409,'Checkout key already used.');
                    return $existing->toArray();
                }
            }
            $owner=$users->get($business->owner_id);
            abort_unless($business->type==='commercial' && $business->status==='active' && $business->verification_status==='approved' && $owner && $owner->status==='active' && $owner->role==='customer' && $owner->owner_status==='approved' && $business->category()->where('is_active',true)->exists(),404);
            abort_unless($service->business_id===$business->id && $slot->service_id===$service->id && $service->status==='active' && $service->is_bookable && (!$service->category_id || $service->category()->where('is_active',true)->exists()),404);
            abort_if($actor->id===$owner->id,409,'Cannot book your own business.');
            abort_unless($slot->status==='available' && $slot->starts_at->isFuture() && $slot->starts_at->gte(now()->addMinutes($service->minimum_notice_minutes)),409,'Slot unavailable.');
            $quantity=(int)$data['quantity'];
            // Locking read avoids stale repeatable-read snapshots.
            $occupied=$slot->bookings()->occupyingCapacity()->lockForUpdate()->get(['id','quantity'])->sum('quantity');
            abort_if($quantity>min($slot->capacity,$service->capacity??$slot->capacity)-$occupied,409,'Insufficient capacity.');
            $unit=(int)round((float)($slot->price_override??$service->price)*1000);
            $subtotal=$unit*$quantity;
            abort_if($subtotal>999999999999 || $unit<0,422,'Invalid total.');
            $discount=0; $offer=null;
            if (!empty($data['offer_id'])) {
                $offer=Offer::active()->forService($service)->lockForUpdate()->findOrFail($data['offer_id']);
                abort_if($quantity<$offer->minimum_quantity || $subtotal===0,409,'Offer not applicable.');
                $used=$offer->bookings()->occupyingCapacity()->lockForUpdate()->get(['id'])->count();
                abort_if($offer->usage_limit!==null && $used >= $offer->usage_limit,409,'Offer exhausted.');
                $discount=$offer->discount_type==='percentage' ? (int)round($subtotal*(float)$offer->discount_value/100) : (int)round((float)$offer->discount_value*1000);
                abort_if($discount<=0 || $discount>$subtotal,409,'Invalid discount.');
            }
            $total=$subtotal-$discount;
            $type=$service->payment_type;
            abort_if($type==='free_reservation' && $total!==0,409,'Invalid free service price.');
            $deposit=$type==='deposit' ? min($total,(int)round((float)$service->deposit_amount*1000)*$quantity) : null;
            abort_if($type==='deposit' && $total>0 && $deposit<=0,409,'Invalid deposit.');
            $rate=$business->currentSubscription()->first()?->commission_rate ?? SubscriptionPlan::where('is_active',true)->where('monthly_price',0)->orderBy('id')->value('commission_rate') ?? 10;
            abort_if($rate<0 || $rate>100,409,'Invalid commission.');
            $money=fn($n)=>number_format($n/1000,3,'.','');
            $pending=$total>0 && in_array($type,['full_payment','deposit'],true);
            $values=['user_id'=>$actor->id,'availability_slot_id'=>$slot->id,'offer_id'=>$offer?->id,'quantity'=>$quantity,'unit_price'=>$money($unit),'subtotal'=>$money($subtotal),'discount_amount'=>$money($discount),'total_amount'=>$money($total),'commission_rate'=>$rate,'commission_amount'=>$money(round($total*(float)$rate/100)),'payment_type'=>$type,'deposit_amount'=>$deposit===null?null:$money($deposit),'currency'=>'JOD','cancellation_policy_snapshot'=>$service->cancellation_policy,'status'=>$pending?'pending_payment':'confirmed'];
            $fingerprint=$this->checkoutFingerprint($values,$slot);
            if (!$create) {
                unset($values['user_id']);
                return $values+[
                    'checkout_fingerprint'=>$fingerprint,
                    'service_id'=>$slot->service_id,
                    'starts_at'=>$slot->starts_at->toISOString(),
                    'ends_at'=>$slot->ends_at->toISOString(),
                    'sandbox_payment_available'=>app()->environment(['local','testing']),
                ];
            }
            if ($checkoutNumber) {
                abort_if($pending && !app()->environment(['local','testing']),409,'Online payment gateway unavailable.');
                abort_unless(hash_equals($fingerprint,(string)($data['expected_quote']??'')),409,'Quote changed. Review the new price and conditions.');
            }
            $booking=new Booking();
            $booking->forceFill($values+['booking_number'=>$checkoutNumber??'YT-'.Str::upper(Str::random(24)),'expires_at'=>$pending?min(now()->addMinutes(15),$slot->starts_at):null,'confirmed_at'=>$pending?null:now()])->save();
            return $booking->toArray();
        },3);
    }
    public function change(User $actor,int $id,string $action,bool $owner=false,?string $reason=null): Booking
    {
        return DB::transaction(function()use($actor,$id,$action,$owner,$reason){
            $query=Booking::query();
            if ($owner) $query->whereHas('availabilitySlot.service.business',fn($q)=>$q->where('owner_id',$actor->id));
            else $query->where('user_id',$actor->id);
            $booking=$query->lockForUpdate()->findOrFail($id);
            $slot=$booking->availabilitySlot;
            if ($action==='cancel') {
                abort_unless(in_array($booking->status,['pending_payment','confirmed'],true) && !$booking->checked_in_at && $slot->starts_at->isFuture(),409,'Cannot cancel.');
                abort_if($booking->payments()->whereIn('status',['pending','paid','partially_refunded'])->exists(),409,'Payment reconciliation required.');
                // Do not guess contractual cancellation rules.
                abort_if(!empty($booking->cancellation_policy_snapshot),409,'Cancellation policy requires review.');
                $booking->forceFill(['status'=>'cancelled','cancelled_at'=>now(),'cancellation_reason'=>$reason,'qr_token_hash'=>null]);
            } elseif ($action==='check_in' && $owner) {
                abort_unless($booking->status==='confirmed' && !$booking->checked_in_at && now()->between($slot->starts_at,$slot->ends_at),409,'Cannot check in.');
                $booking->checked_in_at=now();
            } elseif ($action==='complete' && $owner) {
                abort_unless($booking->status==='confirmed' && $booking->checked_in_at && $slot->ends_at->lte(now()),409,'Cannot complete.');
                $booking->forceFill(['status'=>'completed','completed_at'=>now()]);
            } else abort(403);
            $booking->save(); return $booking;
        },3);
    }
}
<?php
namespace App\Http\Controllers\Api\Discovery;

use App\Http\Controllers\Controller;
use App\Models\{Business,Service,Category,Location,Offer,AvailabilitySlot,Review,Booking};
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Carbon\CarbonImmutable;

class DiscoveryController extends Controller
{
    private function businesses(): Builder
    {
        return Business::query()->where('status','active')->whereHas('category',fn($q)=>$q->where('is_active',true))->where(function($q){
            $q->where('type','public_place')->orWhere(function($q){
                $q->where('type','commercial')->where('verification_status','approved')->whereHas('owner',fn($q)=>$q->where('status','active')->where('role','customer')->where('owner_status','approved'));
            });
        });
    }
    private function services(): Builder
    {
        return Service::query()->where('status','active')->whereIn('business_id',$this->businesses()->select('id'))->where(fn($q)=>$q->whereNull('category_id')->orWhereHas('category',fn($q)=>$q->where('is_active',true)));
    }
    private function offers(): Builder
    {
        $used=Booking::query()->occupyingCapacity()->whereColumn('bookings.offer_id','offers.id')->selectRaw('COUNT(*)');
        return Offer::query()->active()
            ->where(fn($q)=>$q->whereNull('usage_limit')->orWhereRaw('('.$used->toSql().') < offers.usage_limit',$used->getBindings()))
            ->where('discount_value','>',0)->whereIn('offers.business_id',$this->businesses()->select('id'))->where(fn($q)=>$q->whereNull('service_id')->orWhere(fn($q)=>$q->whereIn('service_id',$this->services()->select('id'))->whereHas('service',fn($q)=>$q->whereColumn('services.business_id','offers.business_id'))));
    }
    private function filters(Request $r): array
    {
        return $r->validate(['q'=>'sometimes|string|max:100','category_id'=>'sometimes|integer|min:1','location_id'=>'sometimes|integer|min:1','min_price'=>'sometimes|numeric|min:0|max:999999999','max_price'=>'sometimes|numeric|min:0|max:999999999','per_page'=>'sometimes|integer|min:1|max:50','page'=>'sometimes|integer|min:1|max:10000','sort'=>'sometimes|in:latest,name,price_asc,price_desc']);
    }
    private function descendants(int $id, string $model): array
    {
        $ids=[$id]; $front=[$id];
        while($front){
            $front=array_values(array_diff($model::query()->whereIn('parent_id',$front)->pluck('id')->all(),$ids));
            $ids=array_merge($ids,$front);
        }
        return $ids;
    }
    private function search(Builder $q,array $f): void
    {
        if(isset($f['q'])){
            $term='%'.str_replace(['!','%','_'],['!!','!%','!_'],$f['q']).'%';
            $q->where(fn($q)=>$q->whereRaw("name_en LIKE ? ESCAPE '!'",[$term])->orWhereRaw("name_ar LIKE ? ESCAPE '!'",[$term]));
        }
    }
    private function businessFields(): array
    {
        return ['id','category_id','location_id','name_en','name_ar','slug','description_en','description_ar','type','address_en','address_ar','latitude','longitude','opening_hours'];
    }
    private function serviceFields(): array
    {
        return ['id','business_id','category_id','name_en','name_ar','description_en','description_ar','type','price','pricing_unit','payment_type','deposit_amount','duration_minutes','capacity','minimum_notice_minutes','environment','cancellation_policy','is_bookable'];
    }
    private function media($m): array
    {
        return ['id'=>$m->id,'url'=>$m->url,'media_type'=>$m->media_type,'alt_text_en'=>$m->alt_text_en,'alt_text_ar'=>$m->alt_text_ar,'is_primary'=>$m->is_primary];
    }
    private function cards(Builder $q,array $fields): Builder
    {
        return $q->select($fields)->with(['category:id,name_en,name_ar','primaryMedia'])->withCount('publishedReviews')->withAvg('publishedReviews','rating');
    }
    // Return only the public business fields required by experience cards.
    private function serviceCards(): Builder
    {
        return $this->cards($this->services(), $this->serviceFields())
            ->with([
                'business:id,location_id,name_en,name_ar',
                'business.location:id,name_en,name_ar,type',
            ]);
    }

    private function card($m): array
    {
        $data=$m->toArray(); $data['primary_media']=$m->primaryMedia ? $this->media($m->primaryMedia):null;
        return $data;
    }
    private function page(Builder $q,array $f,?callable $map=null)
    {
        $p=$q->paginate($f['per_page']??15)->withQueryString();
        if($map) $p->through($map);
        return response()->json(['success'=>true,'data'=>$p]);
    }
    public function businessIndex(Request $r)
    {
        $f=$this->filters($r); $q=$this->cards($this->businesses(),$this->businessFields())->with('location:id,name_en,name_ar,type');
        $this->search($q,$f);
        if(isset($f['category_id'])) $q->whereIn('category_id',$this->descendants($f['category_id'],Category::class));
        if(isset($f['location_id'])) $q->whereIn('location_id',$this->descendants($f['location_id'],Location::class));
        if(isset($f['min_price'])||isset($f['max_price'])){
            $s=$this->services(); $this->price($s,$f); $q->whereIn('id',$s->select('business_id'));
        }
        abort_if(in_array($f['sort']??'', ['price_asc','price_desc']),422,'Price sorting is supported for services only.');
        return $this->page($q->orderBy(($f['sort']??'')==='name'?'name_en':'id',($f['sort']??'')==='name'?'asc':'desc')->orderBy('id'),$f,fn($m)=>$this->card($m));
    }
    private function price(Builder $q,array $f): void
    {
        abort_if(isset($f['min_price'],$f['max_price'])&&$f['min_price']>$f['max_price'],422,'Invalid price range.');
        if(isset($f['min_price'])) $q->where('price','>=',$f['min_price']);
        if(isset($f['max_price'])) $q->where('price','<=',$f['max_price']);
    }
    /**
     * A selected date means a slot STARTING on that calendar day in Jordan.
     * Match the price, notice period and effective capacity used at checkout.
     */
    private function matchingDateSlots(string $date, array $filters): Builder
    {
        $day = CarbonImmutable::createFromFormat('!Y-m-d', $date, 'Asia/Amman');
        $today = CarbonImmutable::now('Asia/Amman')->startOfDay();

        abort_if($day->lt($today) || $day->year >= 9999, 422, 'Invalid search date.');

        $timezone = config('app.timezone', 'UTC');
        $now = now();

        $occupied = Booking::query()
            ->occupyingCapacity()
            ->whereColumn('bookings.availability_slot_id', 'availability_slots.id')
            ->selectRaw('COALESCE(SUM(bookings.quantity), 0)');

        $slots = AvailabilitySlot::query()
            ->whereColumn('availability_slots.service_id', 'services.id')
            ->available()
            ->where('starts_at', '>', $now)
            ->where('starts_at', '>=', $day->setTimezone($timezone))
            ->where('starts_at', '<', $day->addDay()->setTimezone($timezone))
            ->whereRaw(
                'availability_slots.starts_at >= DATE_ADD(?, INTERVAL services.minimum_notice_minutes MINUTE)',
                [$now]
            )
            ->whereRaw(
                'LEAST(availability_slots.capacity, COALESCE(services.capacity, availability_slots.capacity)) > ('
                    .$occupied->toSql().')',
                $occupied->getBindings()
            );

        $price = 'COALESCE(availability_slots.price_override, services.price)';
        if (isset($filters['min_price'])) {
            $slots->whereRaw($price.' >= ?', [$filters['min_price']]);
        }
        if (isset($filters['max_price'])) {
            $slots->whereRaw($price.' <= ?', [$filters['max_price']]);
        }

        return $slots;
    }

    public function serviceIndex(Request $r)
    {
        $f = $this->filters($r) + $r->validate([
            'date' => 'sometimes|required|date_format:Y-m-d',
        ]);
        $q = $this->serviceCards();
        $businessFilter = $r->validate(['business_id' => 'sometimes|integer|min:1']);
        if (isset($businessFilter['business_id'])) $q->where('business_id', $businessFilter['business_id']);
        $this->search($q, $f);

        if (isset($f['category_id'])) {
            $q->whereIn('category_id', $this->descendants($f['category_id'], Category::class));
        }
        if (isset($f['location_id'])) {
            $q->whereHas('business', fn ($q) => $q->whereIn(
                'location_id', $this->descendants($f['location_id'], Location::class)
            ));
        }

        $priceColumn = 'price';

        if (isset($f['date'])) {
            abort_if(isset($f['min_price'], $f['max_price'])
                && $f['min_price'] > $f['max_price'], 422, 'Invalid price range.');

            $slots = $this->matchingDateSlots($f['date'], $f);

            $q->where('is_bookable', true)
                ->whereHas('business', fn ($q) => $q->where('type', 'commercial'))
                ->whereExists((clone $slots)->selectRaw('1')->toBase())
                ->addSelect([
                    'available_from_price' => (clone $slots)
                        ->selectRaw('MIN(COALESCE(availability_slots.price_override, services.price))'),
                ]);

            $priceColumn = 'available_from_price';
        } else {
            $this->price($q, $f);
        }

        match ($f['sort'] ?? 'latest') {
            'name' => $q->orderBy('name_en'),
            'price_asc' => $q->orderBy($priceColumn),
            'price_desc' => $q->orderByDesc($priceColumn),
            default => $q->orderByDesc('id'),
        };

        return $this->page($q->orderBy('id'), $f, fn ($m) => $this->card($m));
    }
    public function businessShow(int $business)
    {
        $m=$this->cards($this->businesses(),$this->businessFields())->with('location:id,name_en,name_ar,type')->findOrFail($business);
        return response()->json(['success'=>true,'data'=>$this->card($m)+['media'=>$m->media()->ordered()->limit(30)->get()->map(fn($x)=>$this->media($x)),'services'=>$this->serviceCards()->where('business_id',$business)->orderByDesc('id')->limit(12)->get()->map(fn($x)=>$this->card($x))]]);
    }
    public function serviceShow(int $service)
    {
        $m=$this->serviceCards()->with([
            'business:id,location_id,name_en,name_ar,type,verification_status,address_en,address_ar,latitude,longitude',
        ])->findOrFail($service);
        return response()->json(['success'=>true,'data'=>$this->card($m)+['media'=>$m->media()->ordered()->limit(30)->get()->map(fn($x)=>$this->media($x))]]);
    }
    public function availability(Request $r,int $service)
    {
        $f = $this->filters($r) + $r->validate([
            'date' => 'sometimes|required|date_format:Y-m-d',
        ]);
        $m = $this->services()->whereHas('business', fn ($q) => $q->where('type', 'commercial'))->findOrFail($service);
        abort_unless($m->is_bookable,404);
        $q = AvailabilitySlot::query()
            ->where('service_id', $service)
            ->available()
            ->upcoming()
            ->where('starts_at', '>=', now()->addMinutes($m->minimum_notice_minutes))
            ->withSum(['bookings as occupied' => fn ($q) => $q->occupyingCapacity()], 'quantity');

        if (isset($f['date'])) {
            $day = CarbonImmutable::createFromFormat('!Y-m-d', $f['date'], 'Asia/Amman');
            abort_if($day->lt(CarbonImmutable::now('Asia/Amman')->startOfDay()) || $day->year >= 9999, 422, 'Invalid search date.');
            $zone = config('app.timezone', 'UTC');
            $q->where('starts_at', '>=', $day->setTimezone($zone))
                ->where('starts_at', '<', $day->addDay()->setTimezone($zone));
        }

        // Use the same effective capacity as BookingService::quote.
        if ($m->capacity === null) {
            $q->havingRaw('capacity > COALESCE(occupied, 0)');
        } else {
            $q->havingRaw('LEAST(capacity, ?) > COALESCE(occupied, 0)', [$m->capacity]);
        }

        $p = $q->orderBy('starts_at')->orderBy('id')
            ->simplePaginate($f['per_page'] ?? 15)
            ->through(function ($slot) use ($m) {
                $capacity = min($slot->capacity, $m->capacity ?? $slot->capacity);

                return [
                    'id' => $slot->id,
                    'starts_at' => $slot->starts_at,
                    'ends_at' => $slot->ends_at,
                    'remaining_capacity' => max(0, $capacity - (int) $slot->occupied),
                    'price' => $slot->price_override ?? $m->price,
                ];
            });
        return response()->json(['success'=>true,'data'=>$p]);
    }
    public function offerIndex(Request $r)
    {
        $f=$this->filters($r)+$r->validate(['view'=>'sometimes|in:cards','rank'=>'sometimes|in:discount,ending','offer_id'=>'sometimes|integer|min:1']);
        $services=$this->services()->where('is_bookable',true)->where('price','>',0)
            ->where('payment_type','!=','free_reservation')
            ->whereHas('business',fn($q)=>$q->where('type','commercial'));
        if(isset($f['location_id'])) {
            $ids=$this->descendants($f['location_id'],Location::class);
            $services->whereHas('business',fn($q)=>$q->whereIn('location_id',$ids));
        }
        if(isset($f['category_id'])) {
            $ids=$this->descendants($f['category_id'],Category::class);
            $services->where(fn($q)=>$q->whereIn('category_id',$ids)->orWhere(fn($q)=>$q->whereNull('category_id')->whereHas('business',fn($q)=>$q->whereIn('category_id',$ids))));
        }
        $base='ROUND(deal.price*1000)*offers.minimum_quantity';
        $cut="CASE WHEN offers.discount_type='percentage' THEN ROUND(($base)*offers.discount_value/100) ELSE ROUND(offers.discount_value*1000) END";
        $net="(($base)-($cut))";
        $pairs=$this->offers()->select('offers.id as oid','deal.id as sid')
            ->joinSub($services->select(['id','business_id','name_en','name_ar','price','capacity']),'deal',function($join){
                $join->on('deal.business_id','=','offers.business_id')
                    ->where(fn($q)=>$q->whereNull('offers.service_id')->orWhereColumn('deal.id','offers.service_id'));
            })
            ->whereBetween('offers.minimum_quantity',[1,1000])
            ->where(fn($q)=>$q->whereNull('deal.capacity')->orWhereColumn('deal.capacity','>=','offers.minimum_quantity'))
            ->whereRaw("($base)<=999999999999 AND ($cut)>0 AND $net>=0")
            ->selectRaw("($base) as original_fils,$net as final_fils,($cut)/($base) as saving_ratio");
        if(isset($f['offer_id'])) $pairs->where('offers.id',$f['offer_id']);
        if(isset($f['q'])){
            $like='%'.str_replace(['!','%','_'],['!!','!%','!_'],$f['q']).'%';
            $pairs->where(function($q)use($like){
                foreach(['offers.title_en','offers.title_ar','deal.name_en','deal.name_ar'] as $column)
                    $q->orWhereRaw("$column LIKE ? ESCAPE '!'",[$like]);
                $q->orWhereHas('business',fn($b)=>$b->where(fn($w)=>$w->whereRaw("name_en LIKE ? ESCAPE '!'",[$like])->orWhereRaw("name_ar LIKE ? ESCAPE '!'",[$like])));
            });
        }
        if(isset($f['min_price'])) $pairs->whereRaw("$net>=?",[round($f['min_price']*1000)]);
        if(isset($f['max_price'])) $pairs->whereRaw("$net<=?",[round($f['max_price']*1000)]);
        if(!isset($f['view'])){
            $list=$this->offers()->whereIn('id',(clone $pairs)->select('offers.id'));
            return $this->page($list->orderBy('ends_at')->orderBy('id'),$f);
        }
        $q=Offer::query()->joinSub($pairs,'matches12','matches12.oid','=','offers.id')
            ->select('offers.*','matches12.sid','matches12.original_fils','matches12.final_fils');
        if(($f['rank']??'')==='discount') $q->orderByDesc('matches12.saving_ratio');
        elseif(in_array($f['sort']??'',['price_asc','price_desc'],true)) $q->orderBy('matches12.final_fils',$f['sort']==='price_asc'?'asc':'desc');
        elseif(($f['sort']??'')==='name') $q->orderBy('offers.title_en');
        $page=$q->orderBy('offers.ends_at')->orderBy('offers.id')->orderBy('matches12.sid')->paginate($f['per_page']??12);
        $items=$this->serviceCards()->whereIn('id',$page->getCollection()->pluck('sid'))->get()->keyBy('id');
        $page->through(fn($o)=>$o->only(['id','title_en','title_ar','description_en','description_ar','minimum_quantity','discount_value','discount_type','ends_at','original_fils','final_fils'])+
            ['experience'=>$items->has($o->sid)?$this->card($items->get($o->sid)):null]);
        return response()->json(['success'=>true,'data'=>$page]);
    }
    public function reviews(Request $r,int $business)
    {
        $this->businesses()->findOrFail($business);
        return $this->page(Review::query()->published()->where('business_id',$business)->select(['id','rating','comment','owner_reply','replied_at','created_at','service_id'])->orderByDesc('id'),$this->filters($r));
    }
    public function serviceReviews(Request $r, int $service)
    {
        $m = $this->services()->findOrFail($service);
        return $this->page(
            Review::query()->published()->where('service_id', $m->id)
                ->where('business_id', $m->business_id)
                ->select(['id', 'rating', 'comment', 'owner_reply', 'replied_at', 'created_at'])
                ->orderByDesc('id'),
            $this->filters($r)
        );
    }
    public function categories(Request $r)
    {
        return $this->page(Category::query()->where('is_active',true)->orderBy('name_en')->orderBy('id'),$this->filters($r));
    }
    public function locations(Request $r)
    {
        return $this->page(Location::query()->orderBy('name_en')->orderBy('id'),$this->filters($r));
    }
    public function home()
    {
        return response()->json(['success'=>true,'data'=>['businesses'=>$this->cards($this->businesses(),$this->businessFields())->latest('id')->limit(8)->get()->map(fn($m)=>$this->card($m)),'services'=>$this->serviceCards()->latest('id')->limit(8)->get()->map(fn($m)=>$this->card($m)),'offers'=>$this->offers()->orderBy('ends_at')->limit(8)->get(),'categories'=>Category::query()->where('is_active',true)->whereNull('parent_id')->orderBy('id')->limit(12)->get()]]);
    }
}
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('local_guides', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->restrictOnDelete();
            $table->foreignId('location_id')->constrained()->restrictOnDelete();
            $table->string('title', 160);
            $table->text('bio');
            $table->string('languages', 120);
            $table->string('meeting_point', 255);
            $table->unsignedSmallInteger('duration_minutes');
            $table->unsignedTinyInteger('max_people');
            $table->decimal('price_per_person', 10, 3);
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->text('review_note')->nullable();
            $table->timestamps();
            $table->index(['status','location_id']);
        });
        Schema::create('local_guide_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('local_guide_id')->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->dateTime('starts_at');
            $table->dateTime('ends_at');
            $table->unsignedTinyInteger('people');
            $table->decimal('price_per_person', 10, 3);
            $table->string('meeting_point', 255);
            $table->text('message')->nullable();
            $table->enum('status', ['pending', 'accepted', 'rejected', 'withdrawn'])->default('pending');
            $table->timestamps();
            $table->index(['local_guide_id','status','starts_at']);
            $table->index(['user_id','status']);
        });
    }
    public function down(): void
    {
        Schema::dropIfExists('local_guide_requests');
        Schema::dropIfExists('local_guides');
    }
};

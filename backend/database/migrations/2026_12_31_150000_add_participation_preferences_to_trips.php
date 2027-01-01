<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('trips', function (Blueprint $table) {
            $table->enum('audience', ['anyone', 'women', 'men', 'families'])->default('anyone');
            $table->unsignedTinyInteger('min_age')->nullable();
            $table->unsignedTinyInteger('max_age')->nullable();
            $table->enum('cost_basis', ['estimate', 'per_person', 'shared_total'])->default('estimate');
        });
    }

    public function down(): void
    {
        Schema::table('trips', fn (Blueprint $table) => $table->dropColumn([
            'audience', 'min_age', 'max_age', 'cost_basis',
        ]));
    }
};

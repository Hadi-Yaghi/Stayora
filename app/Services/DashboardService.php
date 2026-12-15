<?php

namespace App\Services;

use App\Models\Room;
use App\Models\Booking;
use App\Models\User;
use App\Models\Payment;
use Illuminate\Database\Eloquent\Builder;

class DashboardService
{
    public function getDashboard(): array
    {
        $today = now()->toDateString();

        return [

            'rooms' => $this->getRoomStatistics($today),

            'bookings' => $this->getBookingStatistics($today),

            'customers' => $this->getCustomerStatistics(),

            'revenue' => $this->getRevenueStatistics(),

            'charts' => $this->getChartData(),

            'recent_bookings' => $this->getRecentBookings()

        ];
    }

    private function getRoomStatistics(string $today): array
    {
        $totalRooms = Room::query()->count();

        $activeRooms = Room::query()
            ->where('is_active', true)
            ->count();

        $occupiedRooms = Room::query()
            ->where('is_active', true)
            ->whereHas('bookings', function (Builder $query) use ($today) {

                $query->where('status', 'confirmed')
                    ->where('check_in', '<=', $today)
                    ->where('check_out', '>', $today);

            })
            ->count();

        $unavailableRooms = Room::query()
            ->where('is_active', true)
            ->whereHas('bookings', function (Builder $query) use ($today) {

                $query->whereIn(
                    'status',
                    AvailabilityService::BLOCKING_STATUSES
                )
                    ->where('check_in', '<=', $today)
                    ->where('check_out', '>', $today);

            })
            ->count();

        $availableRooms = $activeRooms - $unavailableRooms;

        $occupancyRate = $activeRooms > 0
            ? round(($occupiedRooms / $activeRooms) * 100, 2)
            : 0;

        return [

            'total_rooms' => $totalRooms,

            'active_rooms' => $activeRooms,

            'inactive_rooms' => $totalRooms - $activeRooms,

            'available_rooms' => $availableRooms,

            'occupied_rooms' => $occupiedRooms,

            'reserved_pending_rooms' =>
                $unavailableRooms - $occupiedRooms,

            'occupancy_rate' => $occupancyRate

        ];
    }

    private function getBookingStatistics(string $today): array
    {
        $counts = Booking::query()
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $todayCheckIns = Booking::query()
            ->whereIn('status', [
                'confirmed',
                'completed'
            ])
            ->where('check_in', $today)
            ->count();

        $todayCheckOuts = Booking::query()
            ->whereIn('status', [
                'confirmed',
                'completed'
            ])
            ->where('check_out', $today)
            ->count();

        return [

            'total_bookings' => (int) $counts->sum(),

            'pending_verification_bookings' =>
                (int) ($counts['pending_verification'] ?? 0),

            'pending_bookings' =>
                (int) ($counts['pending'] ?? 0),

            'confirmed_bookings' =>
                (int) ($counts['confirmed'] ?? 0),

            'rejected_bookings' =>
                (int) ($counts['rejected'] ?? 0),

            'cancelled_bookings' =>
                (int) ($counts['cancelled'] ?? 0),

            'completed_bookings' =>
                (int) ($counts['completed'] ?? 0),

            'today_check_ins' => $todayCheckIns,

            'today_check_outs' => $todayCheckOuts

        ];
    }

    private function getCustomerStatistics(): array
    {
        $totalCustomers = User::query()
            ->where('role', 'customer')
            ->count();

        $verifiedCustomers = User::query()
            ->where('role', 'customer')
            ->whereNotNull('email_verified_at')
            ->count();

        return [

            'total_customers' => $totalCustomers,

            'verified_customers' => $verifiedCustomers,

            'unverified_customers' =>
                $totalCustomers - $verifiedCustomers

        ];
    }

    private function getRevenueStatistics(): array
    {
        $monthStart = now()
            ->startOfMonth()
            ->toImmutable();

        $nextMonth = $monthStart->addMonth();

        $totalRevenue = $this->paidPayments()
            ->sum('amount');

        $monthlyRevenue = $this->paidPayments()
            ->where('paid_at', '>=', $monthStart)
            ->where('paid_at', '<', $nextMonth)
            ->sum('amount');

        $outstandingPayments = Payment::query()
            ->where('status', 'pending')
            ->whereHas('booking', function (Builder $query) {

                $query->where('status', 'confirmed');

            });

        $outstandingAmount = (clone $outstandingPayments)
            ->sum('amount');

        $outstandingCount = $outstandingPayments->count();

        return [

            'total_revenue' =>
                $this->formatAmount($totalRevenue),

            'monthly_revenue' =>
                $this->formatAmount($monthlyRevenue),

            'outstanding_amount' =>
                $this->formatAmount($outstandingAmount),

            'outstanding_payments_count' =>
                $outstandingCount

        ];
    }

    private function getChartData(): array
    {
        $labels = [];

        $revenue = [];

        $bookings = [];

        $currentMonth = now()
            ->startOfMonth()
            ->toImmutable();

        for ($i = 5; $i >= 0; $i--) {

            $month = $currentMonth->subMonths($i);

            $nextMonth = $month->addMonth();

            $labels[] = $month->format('M Y');

            $monthlyRevenue = $this->paidPayments()
                ->where('paid_at', '>=', $month)
                ->where('paid_at', '<', $nextMonth)
                ->sum('amount');

            $revenue[] = $this->formatAmount(
                $monthlyRevenue
            );

            $bookings[] = Booking::query()
                ->where('created_at', '>=', $month)
                ->where('created_at', '<', $nextMonth)
                ->count();
        }

        return [

            'labels' => $labels,

            'revenue' => $revenue,

            'bookings' => $bookings

        ];
    }

    private function getRecentBookings()
    {
        return Booking::query()
            ->with(['room', 'user', 'payment'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(5)
            ->get();
    }

    private function paidPayments(): Builder
    {
        return Payment::query()
            ->where('status', 'paid')
            ->whereHas('booking', function (Builder $query) {

                $query->whereIn('status', [
                    'confirmed',
                    'completed'
                ]);

            });
    }

    private function formatAmount(
        string|int|float $amount
    ): string
    {
        $parts = explode('.', (string) $amount, 2);

        return $parts[0] . '.' . str_pad(
            $parts[1] ?? '',
            2,
            '0',
            STR_PAD_RIGHT
        );
    }
}

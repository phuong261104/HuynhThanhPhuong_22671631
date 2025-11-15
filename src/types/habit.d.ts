export type habit = {
    id: number
    title: string
    description?: string
    active: number // 1 = active, 0 = inactive
    done_today: number // 1 = done, 0 = not done
    created_at: number // timestamp
}


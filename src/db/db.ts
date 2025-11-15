import { SQLiteDatabase } from "expo-sqlite"
import { habit } from "@/types/habit"

/**
 * Khởi tạo bảng habits trong database và seed dữ liệu mẫu nếu bảng trống
 */
export const initTable = async (db: SQLiteDatabase) => {
    // Tạo bảng nếu chưa có
    await db.execAsync(
        `CREATE TABLE IF NOT EXISTS habits (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT,
            active INTEGER DEFAULT 1,
            done_today INTEGER DEFAULT 0,
            created_at INTEGER
        )`
    )

    // Kiểm tra xem bảng có dữ liệu không
    const result = await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count FROM habits`
    )

    // Nếu bảng trống, seed dữ liệu mẫu
    if (result && result.count === 0) {
        const now = Date.now()
        await db.execAsync(
            `INSERT INTO habits (title, description, active, done_today, created_at) VALUES
            ('Uống 2 lít nước', 'Uống đủ 2 lít nước mỗi ngày để duy trì sức khỏe', 1, 0, ${now}),
            ('Đi bộ 15 phút', 'Đi bộ ít nhất 15 phút mỗi ngày để rèn luyện sức khỏe', 1, 0, ${now}),
            ('Đọc sách 30 phút', 'Đọc sách 30 phút mỗi ngày để mở rộng kiến thức', 1, 0, ${now})`
        )
    }
}

/**
 * Lấy danh sách tất cả habits từ database
 */
export const getAllHabits = async (db: SQLiteDatabase): Promise<habit[]> => {
    const habits = await db.getAllAsync<habit>(
        `SELECT id, title, description, active, done_today, created_at FROM habits WHERE active = 1 ORDER BY created_at DESC`
    )
    return habits || []
}

/**
 * Thêm habit mới vào database
 */
export const insertHabit = async (
    db: SQLiteDatabase,
    title: string,
    description?: string
): Promise<number> => {
    const now = Date.now()
    const result = await db.runAsync(
        `INSERT INTO habits (title, description, active, done_today, created_at) VALUES (?, ?, 1, 0, ?)`,
        [title, description || null, now]
    )
    return result.lastInsertRowId
}

/**
 * Toggle trạng thái done_today của habit (0 ↔ 1)
 */
export const toggleDoneToday = async (
    db: SQLiteDatabase,
    id: number
): Promise<void> => {
    await db.runAsync(
        `UPDATE habits SET done_today = CASE WHEN done_today = 0 THEN 1 ELSE 0 END WHERE id = ?`,
        [id]
    )
}

/**
 * Cập nhật thông tin habit (title và description)
 */
export const updateHabit = async (
    db: SQLiteDatabase,
    id: number,
    title: string,
    description?: string
): Promise<void> => {
    await db.runAsync(
        `UPDATE habits SET title = ?, description = ? WHERE id = ?`,
        [title, description || null, id]
    )
}

/**
 * Xóa habit khỏi database (DELETE)
 */
export const deleteHabit = async (
    db: SQLiteDatabase,
    id: number
): Promise<void> => {
    await db.runAsync(
        `DELETE FROM habits WHERE id = ?`,
        [id]
    )
}


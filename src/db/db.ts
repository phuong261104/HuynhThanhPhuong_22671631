import { SQLiteDatabase } from "expo-sqlite"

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


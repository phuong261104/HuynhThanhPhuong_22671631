import { SQLiteDatabase } from "expo-sqlite"

/**
 * Khởi tạo bảng habits trong database
 */
export const initTable = async (db: SQLiteDatabase) => {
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
}


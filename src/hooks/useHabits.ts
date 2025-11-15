import { useState, useEffect, useCallback, useMemo } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { getAllHabits, insertHabit, toggleDoneToday, updateHabit, deleteHabit } from "@/db/db";
import { habit } from "@/types/habit";
import { Alert } from "react-native";

// API response type (có thể có name hoặc title)
type ApiHabit = {
  name?: string;
  title?: string;
  description?: string;
  active?: number | boolean;
};

export const useHabits = () => {
  const [habits, setHabits] = useState<habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showActiveOnly, setShowActiveOnly] = useState(false);
  const db = useSQLiteContext();

  // Load habits từ database
  const loadHabits = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getAllHabits(db);
      setHabits(data);
    } catch (error) {
      console.error("Error loading habits:", error);
      Alert.alert("Lỗi", "Không thể tải danh sách thói quen");
    } finally {
      setLoading(false);
    }
  }, [db]);

  // Load habits khi component mount
  useEffect(() => {
    loadHabits();
  }, [loadHabits]);

  // Insert habit mới
  const addHabit = useCallback(
    async (title: string, description?: string) => {
      try {
        await insertHabit(db, title, description);
        await loadHabits();
      } catch (error) {
        console.error("Error adding habit:", error);
        throw error;
      }
    },
    [db, loadHabits]
  );

  // Update habit
  const updateHabitById = useCallback(
    async (id: number, title: string, description?: string) => {
      try {
        await updateHabit(db, id, title, description);
        await loadHabits();
      } catch (error) {
        console.error("Error updating habit:", error);
        throw error;
      }
    },
    [db, loadHabits]
  );

  // Delete habit
  const removeHabit = useCallback(
    async (id: number) => {
      try {
        await deleteHabit(db, id);
        await loadHabits();
      } catch (error) {
        console.error("Error deleting habit:", error);
        throw error;
      }
    },
    [db, loadHabits]
  );

  // Toggle done_today
  const toggleDone = useCallback(
    async (id: number) => {
      try {
        await toggleDoneToday(db, id);
        await loadHabits();
      } catch (error) {
        console.error("Error toggling done_today:", error);
        throw error;
      }
    },
    [db, loadHabits]
  );

  // Import từ API
  const importFromAPI = useCallback(async (customUrl?: string) => {
    setImportLoading(true);
    setImportError(null);

    try {
      // Sử dụng URL từ người dùng hoặc URL mặc định
      const API_URL = customUrl?.trim() || "https://jsonplaceholder.typicode.com/posts?_limit=5";
      
      const response = await fetch(API_URL);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Parse response từ API
      const rawData = await response.json();
      
      // Map dữ liệu từ API response
      let apiData: ApiHabit[] = [];
      
      if (Array.isArray(rawData)) {
        // Nếu API trả về array trực tiếp
        apiData = rawData.map((item: any) => ({
          name: item.name,
          title: item.title,
          description: item.description || item.body,
          active: item.active !== undefined ? item.active : 1,
        }));
      } else if (rawData.data && Array.isArray(rawData.data)) {
        // Nếu API trả về { data: [...] }
        apiData = rawData.data.map((item: any) => ({
          name: item.name,
          title: item.title,
          description: item.description || item.body,
          active: item.active !== undefined ? item.active : 1,
        }));
      } else {
        // Nếu API không trả về đúng format, sử dụng dữ liệu mẫu
        apiData = [
          { name: "Tập thể dục buổi sáng", description: "Tập thể dục 30 phút mỗi buổi sáng", active: 1 },
          { title: "Thiền định", description: "Thiền định 10 phút mỗi ngày", active: 1 },
          { name: "Ghi nhật ký", description: "Ghi lại những điều biết ơn mỗi ngày", active: 1 },
          { title: "Học tiếng Anh", description: "Học 20 từ mới mỗi ngày", active: 0 },
          { name: "Ngủ đủ 8 giờ", description: "Đảm bảo ngủ đủ 8 giờ mỗi đêm", active: 1 },
        ];
      }

      // Map dữ liệu từ API: name/title → title, active → active
      const mappedHabits = apiData.map((item) => ({
        title: item.title || item.name || "",
        description: item.description || undefined,
        active: typeof item.active === "boolean" ? (item.active ? 1 : 0) : (item.active ?? 1),
      })).filter((item) => item.title.trim() !== ""); // Lọc bỏ các item không có title

      // Lấy danh sách tất cả habits hiện tại (kể cả inactive) để kiểm tra trùng
      const allCurrentHabits = await db.getAllAsync<habit>(
        `SELECT id, title, description, active, done_today, created_at FROM habits`
      );
      const existingTitles = new Set(allCurrentHabits.map((h) => h.title.toLowerCase().trim()));

      // Lọc bỏ các habits trùng title (so sánh không phân biệt hoa thường)
      const newHabits = mappedHabits.filter(
        (habit) => !existingTitles.has(habit.title.toLowerCase().trim())
      );

      // Insert các habits mới
      let importedCount = 0;
      for (const habit of newHabits) {
        try {
          await insertHabit(db, habit.title, habit.description);
          importedCount++;
        } catch (error) {
          console.error("Error inserting habit:", error);
        }
      }

      // Refresh danh sách
      await loadHabits();

      // Hiển thị thông báo kết quả
      const skippedCount = mappedHabits.length - newHabits.length;
      let message = `Đã import thành công ${importedCount} thói quen mới.`;
      if (skippedCount > 0) {
        message += ` Bỏ qua ${skippedCount} thói quen trùng lặp.`;
      }
      Alert.alert("Thành công", message);
    } catch (error) {
      console.error("Error importing from API:", error);
      const errorMessage = error instanceof Error ? error.message : "Không thể kết nối đến API";
      setImportError(errorMessage);
      Alert.alert("Lỗi", `Không thể import từ API: ${errorMessage}`);
    } finally {
      setImportLoading(false);
    }
  }, [db, loadHabits]);

  // Filter habits based on search query and active filter
  const filteredHabits = useMemo(() => {
    let result = habits;

    // Filter by active status if showActiveOnly is true
    if (showActiveOnly) {
      result = result.filter((habit) => habit.active === 1);
    }

    // Filter by search query (case-insensitive)
    if (searchQuery.trim()) {
      const query = searchQuery.trim().toLowerCase();
      result = result.filter((habit) =>
        habit.title.toLowerCase().includes(query)
      );
    }

    return result;
  }, [habits, searchQuery, showActiveOnly]);

  return {
    // State
    habits,
    loading,
    importLoading,
    importError,
    searchQuery,
    showActiveOnly,
    filteredHabits,
    // Actions
    loadHabits,
    addHabit,
    updateHabitById,
    removeHabit,
    toggleDone,
    importFromAPI,
    setSearchQuery,
    setShowActiveOnly,
  };
};


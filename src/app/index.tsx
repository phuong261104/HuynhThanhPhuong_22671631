import { View, Text, FlatList, StyleSheet, Modal, TextInput, TouchableOpacity, Alert, Switch } from "react-native";
import { useState, useEffect, useMemo, useCallback } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { getAllHabits, insertHabit, toggleDoneToday, updateHabit, deleteHabit } from "@/db/db";
import { habit } from "@/types/habit";

export default function Index() {
  const [habits, setHabits] = useState<habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [titleError, setTitleError] = useState("");
  const [editingHabit, setEditingHabit] = useState<habit | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showActiveOnly, setShowActiveOnly] = useState(false);
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const db = useSQLiteContext();

  const loadHabits = useCallback(async () => {
    try {
      const data = await getAllHabits(db);
      setHabits(data);
    } catch (error) {
      console.error("Error loading habits:", error);
    } finally {
      setLoading(false);
    }
  }, [db]);

  useEffect(() => {
    loadHabits();
  }, [loadHabits]);

  const handleAddHabit = async () => {
    // Validate title
    if (!title.trim()) {
      setTitleError("Tiêu đề không được để trống");
      return;
    }

    setTitleError("");
    try {
      if (editingHabit) {
        // Edit mode
        await updateHabit(db, editingHabit.id, title.trim(), description.trim() || undefined);
      } else {
        // Add mode
        await insertHabit(db, title.trim(), description.trim() || undefined);
      }
      // Reset form
      setTitle("");
      setDescription("");
      setEditingHabit(null);
      setModalVisible(false);
      // Refresh danh sách
      await loadHabits();
    } catch (error) {
      console.error("Error saving habit:", error);
      Alert.alert("Lỗi", editingHabit ? "Không thể cập nhật thói quen" : "Không thể thêm thói quen mới");
    }
  };

  const handleOpenModal = () => {
    setTitle("");
    setDescription("");
    setTitleError("");
    setEditingHabit(null);
    setModalVisible(true);
  };

  const handleEditHabit = useCallback((habit: habit) => {
    setTitle(habit.title);
    setDescription(habit.description || "");
    setTitleError("");
    setEditingHabit(habit);
    setModalVisible(true);
  }, []);

  const handleCloseModal = () => {
    setModalVisible(false);
    setTitle("");
    setDescription("");
    setTitleError("");
    setEditingHabit(null);
  };

  const handleToggleDone = useCallback(async (id: number) => {
    try {
      await toggleDoneToday(db, id);
      // Refresh danh sách
      await loadHabits();
    } catch (error) {
      console.error("Error toggling done_today:", error);
      Alert.alert("Lỗi", "Không thể cập nhật trạng thái");
    }
  }, [db, loadHabits]);

  const handleDeleteHabit = useCallback((habit: habit) => {
    Alert.alert(
      "Xác nhận xóa",
      `Bạn có chắc chắn muốn xóa thói quen "${habit.title}"?`,
      [
        {
          text: "Hủy",
          style: "cancel",
        },
        {
          text: "Xóa",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteHabit(db, habit.id);
              // Refresh danh sách
              await loadHabits();
            } catch (error) {
              console.error("Error deleting habit:", error);
              Alert.alert("Lỗi", "Không thể xóa thói quen");
            }
          },
        },
      ]
    );
  }, [db, loadHabits]);

  // API response type (có thể có name hoặc title)
  type ApiHabit = {
    name?: string;
    title?: string;
    description?: string;
    active?: number | boolean;
  };

  const handleImportFromAPI = useCallback(async () => {
    setImportLoading(true);
    setImportError(null);

    try {
      // API endpoint mẫu - có thể thay đổi URL này thành API thực tế của bạn
      const API_URL = "https://jsonplaceholder.typicode.com/posts?_limit=5";
      
      const response = await fetch(API_URL);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Parse response từ API
      const rawData = await response.json();
      
      // Map dữ liệu từ API response
      // API có thể trả về dữ liệu với cấu trúc khác nhau, cần map lại
      // Ví dụ: { name: "...", active: 1 } hoặc { title: "...", active: true }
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

  const renderItem = useCallback(({ item }: { item: habit }) => {
    const isDone = item.done_today === 1;
    return (
      <View
        style={[
          styles.itemContainer,
          isDone && styles.itemContainerDone,
        ]}
      >
        <TouchableOpacity
          style={styles.itemContent}
          onPress={() => handleToggleDone(item.id)}
          activeOpacity={0.7}
        >
          <View style={styles.itemHeader}>
            <Text style={[styles.itemTitle, isDone && styles.itemTitleDone]}>
              {item.title}
            </Text>
            {isDone && (
              <View style={styles.checkIcon}>
                <Text style={styles.checkIconText}>✓</Text>
              </View>
            )}
          </View>
          {item.description && (
            <Text style={[styles.itemDescription, isDone && styles.itemDescriptionDone]}>
              {item.description}
            </Text>
          )}
          <View style={styles.statusContainer}>
            <Text style={styles.statusLabel}>Trạng thái hôm nay: </Text>
            <Text
              style={[
                styles.statusValue,
                isDone ? styles.done : styles.notDone,
              ]}
            >
              {isDone ? "Đã hoàn thành" : "Chưa hoàn thành"}
            </Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => handleEditHabit(item)}
          activeOpacity={0.7}
        >
          <Text style={styles.editButtonText}>Sửa</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeleteHabit(item)}
          activeOpacity={0.7}
        >
          <Text style={styles.deleteButtonText}>Xóa</Text>
        </TouchableOpacity>
      </View>
    );
  }, [handleToggleDone, handleEditHabit, handleDeleteHabit]);

  const renderEmptyState = () => {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>
          Chưa có thói quen nào, hãy thêm một thói quen mới!
        </Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Đang tải...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Tìm kiếm thói quen..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#9CA3AF"
        />
        <View style={styles.filterContainer}>
          <Text style={styles.filterLabel}>Chỉ hiển thị active</Text>
          <Switch
            value={showActiveOnly}
            onValueChange={setShowActiveOnly}
            trackColor={{ false: "#D1D5DB", true: "#3B82F6" }}
            thumbColor="#FFFFFF"
          />
        </View>
        <TouchableOpacity
          style={[styles.importButton, importLoading && styles.importButtonDisabled]}
          onPress={handleImportFromAPI}
          disabled={importLoading}
          activeOpacity={0.7}
        >
          <Text style={styles.importButtonText}>
            {importLoading ? "Đang import..." : "Import từ API"}
          </Text>
        </TouchableOpacity>
        {importError && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{importError}</Text>
          </View>
        )}
      </View>
      <FlatList
        data={filteredHabits}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={
          filteredHabits.length === 0 ? styles.emptyListContainer : styles.listContainer
        }
      />
      <TouchableOpacity style={styles.addButton} onPress={handleOpenModal}>
        <Text style={styles.addButtonText}>+</Text>
      </TouchableOpacity>
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCloseModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {editingHabit ? "Sửa thói quen" : "Thêm thói quen mới"}
            </Text>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Tiêu đề *</Text>
              <TextInput
                style={[styles.input, titleError && styles.inputError]}
                placeholder="Nhập tiêu đề thói quen"
                value={title}
                onChangeText={(text) => {
                  setTitle(text);
                  if (titleError) setTitleError("");
                }}
              />
              {titleError ? (
                <Text style={styles.errorText}>{titleError}</Text>
              ) : null}
            </View>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Mô tả (tùy chọn)</Text>
              <TextInput
                style={styles.input}
                placeholder="Nhập mô tả thói quen"
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
              />
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={handleCloseModal}
              >
                <Text style={styles.cancelButtonText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.saveButton]}
                onPress={handleAddHabit}
              >
                <Text style={styles.saveButtonText}>Lưu</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  searchContainer: {
    padding: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  searchInput: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: "#111827",
    backgroundColor: "#F9FAFB",
    marginBottom: 12,
  },
  filterContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
  },
  importButton: {
    marginTop: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: "#10B981",
    alignItems: "center",
    justifyContent: "center",
  },
  importButtonDisabled: {
    backgroundColor: "#9CA3AF",
    opacity: 0.6,
  },
  importButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  errorContainer: {
    marginTop: 8,
    padding: 12,
    borderRadius: 8,
    backgroundColor: "#FEE2E2",
    borderWidth: 1,
    borderColor: "#EF4444",
  },
  listContainer: {
    padding: 16,
  },
  emptyListContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  itemContainer: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    flexDirection: "row",
    alignItems: "center",
  },
  itemContainerDone: {
    backgroundColor: "#D1FAE5",
    borderColor: "#10B981",
  },
  itemContent: {
    gap: 8,
    flex: 1,
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  itemTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
    flex: 1,
  },
  itemTitleDone: {
    color: "#065F46",
  },
  itemDescription: {
    fontSize: 14,
    color: "#6B7280",
    lineHeight: 20,
  },
  itemDescriptionDone: {
    color: "#047857",
  },
  checkIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#10B981",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 12,
  },
  checkIconText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  statusLabel: {
    fontSize: 14,
    color: "#6B7280",
  },
  statusValue: {
    fontSize: 14,
    fontWeight: "600",
  },
  done: {
    color: "#10B981",
  },
  notDone: {
    color: "#EF4444",
  },
  editButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: "#3B82F6",
    marginLeft: 12,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#FFFFFF",
  },
  deleteButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: "#EF4444",
    marginLeft: 8,
  },
  deleteButtonText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#FFFFFF",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 24,
  },
  loadingText: {
    fontSize: 16,
    color: "#6B7280",
    textAlign: "center",
  },
  addButton: {
    position: "absolute",
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#3B82F6",
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  addButtonText: {
    fontSize: 32,
    color: "#FFFFFF",
    fontWeight: "300",
    lineHeight: 32,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 24,
    width: "90%",
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 20,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: "#111827",
    backgroundColor: "#FFFFFF",
  },
  inputError: {
    borderColor: "#EF4444",
  },
  errorText: {
    fontSize: 12,
    color: "#EF4444",
    marginTop: 4,
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 24,
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    minWidth: 80,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#F3F4F6",
    marginRight: 12,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#374151",
  },
  saveButton: {
    backgroundColor: "#3B82F6",
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#FFFFFF",
  },
});


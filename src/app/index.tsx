import { View, Text, FlatList, StyleSheet, Modal, TextInput, TouchableOpacity, Alert, Switch, RefreshControl, ActivityIndicator } from "react-native";
import { useState, useCallback } from "react";
import { useHabits } from "@/hooks/useHabits";
import { habit } from "@/types/habit";

export default function Index() {
  const {
    loading,
    importLoading,
    importError,
    searchQuery,
    showActiveOnly,
    filteredHabits,
    loadHabits,
    addHabit,
    updateHabitById,
    removeHabit,
    toggleDone,
    importFromAPI,
    setSearchQuery,
    setShowActiveOnly,
  } = useHabits();

  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [titleError, setTitleError] = useState("");
  const [editingHabit, setEditingHabit] = useState<habit | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [apiUrl, setApiUrl] = useState("");
  const [showApiUrlInput, setShowApiUrlInput] = useState(false);

  const handleAddHabit = useCallback(async () => {
    // Validate title
    if (!title.trim()) {
      setTitleError("Tiêu đề không được để trống");
      return;
    }

    setTitleError("");
    try {
      if (editingHabit) {
        // Edit mode
        await updateHabitById(editingHabit.id, title.trim(), description.trim() || undefined);
      } else {
        // Add mode
        await addHabit(title.trim(), description.trim() || undefined);
      }
      // Reset form
      setTitle("");
      setDescription("");
      setEditingHabit(null);
      setModalVisible(false);
    } catch (error) {
      console.error("Error saving habit:", error);
      Alert.alert("Lỗi", editingHabit ? "Không thể cập nhật thói quen" : "Không thể thêm thói quen mới");
    }
  }, [title, description, editingHabit, addHabit, updateHabitById]);

  const handleOpenModal = useCallback(() => {
    setTitle("");
    setDescription("");
    setTitleError("");
    setEditingHabit(null);
    setModalVisible(true);
  }, []);

  const handleEditHabit = useCallback((habit: habit) => {
    setTitle(habit.title);
    setDescription(habit.description || "");
    setTitleError("");
    setEditingHabit(habit);
    setModalVisible(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalVisible(false);
    setTitle("");
    setDescription("");
    setTitleError("");
    setEditingHabit(null);
  }, []);

  const handleToggleDone = useCallback(async (id: number) => {
    try {
      await toggleDone(id);
    } catch (error) {
      console.error("Error toggling done_today:", error);
      Alert.alert("Lỗi", "Không thể cập nhật trạng thái");
    }
  }, [toggleDone]);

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
              await removeHabit(habit.id);
            } catch (error) {
              console.error("Error deleting habit:", error);
              Alert.alert("Lỗi", "Không thể xóa thói quen");
            }
          },
        },
      ]
    );
  }, [removeHabit]);

  const handleImportFromAPI = useCallback(async () => {
    await importFromAPI(apiUrl);
  }, [importFromAPI, apiUrl]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadHabits();
    } finally {
      setRefreshing(false);
    }
  }, [loadHabits]);

  const renderItem = useCallback(({ item }: { item: habit }) => {
    const isDone = item.done_today === 1;
    const isDisabled = loading || importLoading;
    return (
      <View
        style={[
          styles.itemContainer,
          isDone && styles.itemContainerDone,
        ]}
      >
        <TouchableOpacity
          style={styles.itemContent}
          onPress={() => !isDisabled && handleToggleDone(item.id)}
          activeOpacity={0.7}
          disabled={isDisabled}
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
          style={[styles.editButton, isDisabled && styles.buttonDisabled]}
          onPress={() => !isDisabled && handleEditHabit(item)}
          activeOpacity={0.7}
          disabled={isDisabled}
        >
          <Text style={styles.editButtonText}>Sửa</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.deleteButton, isDisabled && styles.buttonDisabled]}
          onPress={() => !isDisabled && handleDeleteHabit(item)}
          activeOpacity={0.7}
          disabled={isDisabled}
        >
          <Text style={styles.deleteButtonText}>Xóa</Text>
        </TouchableOpacity>
      </View>
    );
  }, [loading, importLoading, handleToggleDone, handleEditHabit, handleDeleteHabit]);

  const renderEmptyState = useCallback(() => {
    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIconContainer}>
          <Text style={styles.emptyIcon}>📋</Text>
        </View>
        <Text style={styles.emptyTitle}>Chưa có thói quen nào</Text>
        <Text style={styles.emptyText}>
          {searchQuery.trim() || showActiveOnly
            ? "Không tìm thấy thói quen phù hợp với bộ lọc của bạn"
            : "Hãy thêm một thói quen mới để bắt đầu theo dõi!"}
        </Text>
        {!searchQuery.trim() && !showActiveOnly && (
          <TouchableOpacity
            style={styles.emptyActionButton}
            onPress={handleOpenModal}
            disabled={loading || importLoading}
          >
            <Text style={styles.emptyActionButtonText}>Thêm thói quen đầu tiên</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }, [searchQuery, showActiveOnly, loading, importLoading, handleOpenModal]);

  if (loading && !refreshing) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={styles.loadingText}>Đang tải...</Text>
        </View>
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
          editable={!loading && !importLoading}
        />
        <View style={styles.filterContainer}>
          <Text style={styles.filterLabel}>Chỉ hiển thị active</Text>
          <Switch
            value={showActiveOnly}
            onValueChange={setShowActiveOnly}
            trackColor={{ false: "#D1D5DB", true: "#3B82F6" }}
            thumbColor="#FFFFFF"
            disabled={loading || importLoading}
          />
        </View>
        <TouchableOpacity
          style={styles.apiUrlToggle}
          onPress={() => setShowApiUrlInput(!showApiUrlInput)}
          activeOpacity={0.7}
          disabled={loading || importLoading}
        >
          <Text style={styles.apiUrlToggleLabel}>
            {showApiUrlInput ? "Ẩn" : "Hiện"} URL API tùy chỉnh
          </Text>
          <Text style={styles.apiUrlToggleIcon}>
            {showApiUrlInput ? "▲" : "▼"}
          </Text>
        </TouchableOpacity>
        {showApiUrlInput && (
          <View style={styles.apiUrlContainer}>
            <Text style={styles.apiUrlLabel}>URL API (để trống để dùng mặc định)</Text>
            <TextInput
              style={styles.apiUrlInput}
              placeholder="https://jsonplaceholder.typicode.com/posts?_limit=5"
              value={apiUrl}
              onChangeText={setApiUrl}
              placeholderTextColor="#9CA3AF"
              editable={!loading && !importLoading}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
          </View>
        )}
        <TouchableOpacity
          style={[styles.importButton, (importLoading || loading) && styles.importButtonDisabled]}
          onPress={handleImportFromAPI}
          disabled={importLoading || loading}
          activeOpacity={0.7}
        >
          {importLoading ? (
            <View style={styles.importButtonContent}>
              <ActivityIndicator size="small" color="#FFFFFF" style={styles.importButtonSpinner} />
              <Text style={styles.importButtonText}>Đang import...</Text>
            </View>
          ) : (
            <Text style={styles.importButtonText}>Import từ API</Text>
          )}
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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#3B82F6"]}
            tintColor="#3B82F6"
          />
        }
      />
      <TouchableOpacity
        style={[styles.addButton, (loading || importLoading) && styles.addButtonDisabled]}
        onPress={handleOpenModal}
        disabled={loading || importLoading}
        activeOpacity={0.7}
      >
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
                editable={!loading && !importLoading}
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
                editable={!loading && !importLoading}
              />
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={handleCloseModal}
                disabled={loading || importLoading}
              >
                <Text style={styles.cancelButtonText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.saveButton, (loading || importLoading) && styles.buttonDisabled]}
                onPress={handleAddHabit}
                disabled={loading || importLoading}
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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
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
  apiUrlToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  apiUrlToggleLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
  },
  apiUrlToggleIcon: {
    fontSize: 12,
    color: "#6B7280",
  },
  apiUrlContainer: {
    marginTop: 8,
    marginBottom: 12,
  },
  apiUrlLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
    marginBottom: 8,
  },
  apiUrlInput: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: "#111827",
    backgroundColor: "#F9FAFB",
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
  importButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  importButtonSpinner: {
    marginRight: 4,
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
  buttonDisabled: {
    opacity: 0.5,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 8,
    textAlign: "center",
  },
  emptyText: {
    fontSize: 16,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 24,
  },
  emptyActionButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    backgroundColor: "#3B82F6",
  },
  emptyActionButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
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
  addButtonDisabled: {
    opacity: 0.5,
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

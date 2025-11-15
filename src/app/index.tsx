import { View, Text, FlatList, StyleSheet } from "react-native";
import { useState, useEffect } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { getAllHabits } from "@/db/db";
import { habit } from "@/types/habit";

export default function Index() {
  const [habits, setHabits] = useState<habit[]>([]);
  const [loading, setLoading] = useState(true);
  const db = useSQLiteContext();

  useEffect(() => {
    const loadHabits = async () => {
      try {
        const data = await getAllHabits(db);
        setHabits(data);
      } catch (error) {
        console.error("Error loading habits:", error);
      } finally {
        setLoading(false);
      }
    };

    loadHabits();
  }, [db]);

  const renderItem = ({ item }: { item: habit }) => {
    return (
      <View style={styles.itemContainer}>
        <View style={styles.itemContent}>
          <Text style={styles.itemTitle}>{item.title}</Text>
          {item.description && (
            <Text style={styles.itemDescription}>{item.description}</Text>
          )}
          <View style={styles.statusContainer}>
            <Text style={styles.statusLabel}>Trạng thái hôm nay: </Text>
            <Text
              style={[
                styles.statusValue,
                item.done_today === 1 ? styles.done : styles.notDone,
              ]}
            >
              {item.done_today === 1 ? "Đã hoàn thành" : "Chưa hoàn thành"}
            </Text>
          </View>
        </View>
      </View>
    );
  };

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
      <FlatList
        data={habits}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={
          habits.length === 0 ? styles.emptyListContainer : styles.listContainer
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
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
  },
  itemContent: {
    gap: 8,
  },
  itemTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
  },
  itemDescription: {
    fontSize: 14,
    color: "#6B7280",
    lineHeight: 20,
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
});


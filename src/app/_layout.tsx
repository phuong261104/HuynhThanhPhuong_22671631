import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import "../global.css";
import { Tabs } from "expo-router";
import { Icon } from 'react-native-paper'
import { Text, View } from "react-native";
import { SQLiteProvider } from "expo-sqlite";
import { initTable } from "@/db/db";

export default function Layout() {
  return (
    <SQLiteProvider databaseName="habits.db" onInit={(db) => initTable(db)}>
      <SafeAreaProvider>
        <SafeAreaView className="flex flex-1 bg-white" edges={['top']}>
          {/* Header */}
          <View className="bg-white border-b border-gray-200 px-4 py-3">
            <View className="flex-row items-center justify-center">
              <Icon source="check-circle" size={28} color="#7C3AED" />
              <Text className="text-2xl font-bold text-gray-800 ml-2">
                HABIT TRACKER
              </Text>
            </View>
          </View>

          {/* Tabs */}
          <Tabs 
            screenOptions={{ 
              headerShown: false, 
              tabBarActiveTintColor: "#7C3AED",
              tabBarInactiveTintColor: "#9CA3AF",
              tabBarStyle: {
                backgroundColor: "#FFFFFF",
                borderTopWidth: 1,
                borderTopColor: "#E5E7EB",
                paddingBottom: 8,
                paddingTop: 8,
                height: 65,
                elevation: 8,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: -2 },
                shadowOpacity: 0.1,
                shadowRadius: 4
              },
              tabBarLabelStyle: {
                fontSize: 12,
                fontWeight: '600',
                marginTop: 4
              }
            }} 
          >
            <Tabs.Screen 
              name="index" 
              options={{
                tabBarLabel: "Trang chủ",
                tabBarIcon: ({ color, focused }) => (
                  <Icon 
                    size={24} 
                    color={color} 
                    source={focused ? "home" : "home-outline"} 
                  />
                )
              }} 
            />
            <Tabs.Screen 
              name="form" 
              options={{
                tabBarLabel: "Thêm mới",
                tabBarIcon: ({ color, focused }) => (
                  <Icon 
                    size={24} 
                    color={color} 
                    source={focused ? "plus-circle" : "plus-circle-outline"} 
                  />
                )
              }} 
            />
            <Tabs.Screen 
              name="trash" 
              options={{
                tabBarLabel: "Đã xóa",
                tabBarIcon: ({ color, focused }) => (
                  <Icon 
                    size={24} 
                    color={color} 
                    source={focused ? "delete" : "delete-outline"} 
                  />
                )
              }} 
            />
            <Tabs.Screen 
              name="syns" 
              options={{
                tabBarLabel: "Đồng bộ",
                tabBarIcon: ({ color, focused }) => (
                  <Icon 
                    size={24} 
                    color={color} 
                    source={focused ? "sync" : "sync-outline"} 
                  />
                )
              }} 
            />
            <Tabs.Screen 
              name="static" 
              options={{
                tabBarLabel: "Thống kê",
                tabBarIcon: ({ color, focused }) => (
                  <Icon 
                    size={24} 
                    color={color} 
                    source={focused ? "chart-bar" : "chart-line"} 
                  />
                )
              }} 
            />
          </Tabs>
        </SafeAreaView>
      </SafeAreaProvider>
    </SQLiteProvider>
  )
}

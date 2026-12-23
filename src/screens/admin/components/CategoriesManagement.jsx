import { useTheme } from "../../../constant/ThemeContext";
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
} from "react-native";
import { toast } from "sonner-native";
import {
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
} from "../../../services/ledgerApi";
import { Plus, Edit2, Trash2 } from "lucide-react-native";
import { RefreshControl } from "react-native-gesture-handler";

export default function CategoriesManagement() {
  const { theme } = useTheme();
  const styles = stylesFor(theme);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [code, setCode] = useState("");
  const [label, setLabel] = useState("");

  const {
    data: categories,
    isLoading,
    refetch,
    isFetching,
  } = useGetCategoriesQuery();
  const [createCategory, { isLoading: isSaving }] = useCreateCategoryMutation();
  const [updateCategory] = useUpdateCategoryMutation();
  const [deleteCategory] = useDeleteCategoryMutation();

  const handleOpenModal = (item = null) => {
    if (item) {
      setEditingCategory(item);
      setCode(item.code);
      setLabel(item.label);
    } else {
      setEditingCategory(null);
      setCode("");
      setLabel("");
    }
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!code || !label) return toast.error("Error", "Fill all fields");
    const payload = { code: code.trim().toUpperCase(), label: label.trim() };
    try {
      if (editingCategory)
        await updateCategory({ id: editingCategory.id, ...payload }).unwrap();
      else await createCategory(payload).unwrap();
      setShowModal(false);
    } catch (e) {
      toast.error("Error", "Failed to save");
    }
  };

  const handleDelete = (id) => {
    Alert.alert("Delete", "Are you sure?", [
      { text: "Cancel" },
      { text: "Delete", onPress: () => deleteCategory(id) },
    ]);
  };

  const renderItem = ({ item }) => (
    <View style={styles.itemCard}>
      <View style={{ flex: 1 }}>
        <Text style={styles.itemLabel}>{item.label}</Text>
        <Text style={styles.itemCode}>{item.code}</Text>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity
          onPress={() => handleOpenModal(item)}
          style={styles.iconBtn}
        >
          <Edit2 size={18} color={theme.secondary} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => handleDelete(item.id)}
          style={styles.iconBtn}
        >
          <Trash2 size={18} color={theme.error} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {isLoading ? (
        <ActivityIndicator
          size="large"
          color={theme.accent}
          style={{ marginTop: 50 }}
        />
      ) : (
        <FlatList
          data={categories}
          renderItem={renderItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={
            <RefreshControl
              refreshing={isFetching}
              onRefresh={refetch}
              colors={[theme.accent]}
            />
          }
        />
      )}
      <TouchableOpacity style={styles.fab} onPress={() => handleOpenModal()}>
        <Plus size={24} color="white" />
      </TouchableOpacity>
      <Modal
        visible={showModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {editingCategory ? "Edit Category" : "New Category"}
            </Text>
            <Text style={{ color: theme.text, fontWeight: "600" }}>Code</Text>
            <TextInput
              style={styles.input}
              placeholder="Code (e.g. SEEDS)"
              value={code}
              onChangeText={setCode}
              autoCapitalize="characters"
            />
            <Text style={{ color: theme.text, fontWeight: "600" }}>Label</Text>
            <TextInput
              style={styles.input}
              placeholder="Label (e.g. Seeds Purchase)"
              value={label}
              onChangeText={setLabel}
            />
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSave}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.saveBtnText}>Save</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setShowModal(false)}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const stylesFor = theme => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  itemCard: {
    flexDirection: "row",
    backgroundColor: theme.primary,
    padding: 16,
    borderRadius: 16,
    marginBottom: 10,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  itemLabel: { fontSize: 16, fontWeight: "600", color: theme.heading },
  itemCode: {
    fontSize: 12,
    color: theme.secondary,
    marginTop: 2,
    backgroundColor: theme.background,
    alignSelf: "flex-start",
    paddingHorizontal: 6,
    borderRadius: 4,
  },
  actions: { flexDirection: "row", gap: 10 },
  iconBtn: { padding: 6 },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 30,
    backgroundColor: theme.accent,
    borderWidth: 1,
    borderColor: theme.border,

    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    elevation: 6,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: theme.primary,
    width: "85%",
    padding: 24,
    borderRadius: 16,
  },
  modalTitle: { color: theme.heading, fontSize: 18, fontWeight: "700", marginBottom: 16 },
  input: {
    color: theme.text,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  saveBtn: {
    backgroundColor: theme.accent,
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 8,
  },
  saveBtnText: { color: theme.onAccent, fontWeight: "600" },
  cancelBtn: { alignItems: "center", padding: 10 },
  cancelText: { color: theme.secondary, fontWeight: "500" },
});

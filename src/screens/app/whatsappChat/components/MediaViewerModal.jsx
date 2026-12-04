import React, { useEffect, useState } from "react";
import {
  Modal,
  View,
  Image,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Video from "react-native-video";
import Ionicons from "react-native-vector-icons/Ionicons";
import { CHAT_COLORS } from "../../../../utils/whatsappChat";

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "#000" }, // suggest: CHAT_COLORS.mediaOverlay
  closeBtn: { alignSelf: "flex-end", padding: 12 },
  content: { flex: 1, alignItems: "center", justifyContent: "center" },
  media: { width: "100%", height: "100%" },
  loader: { position: "absolute" },
  errorText: { color: "#fff", fontSize: 14 },
});

const MediaViewerModal = ({ media, onClose }) => {
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  // Reset state each time a new media item is opened
  useEffect(() => {
    setLoading(true);
    setFailed(false);
  }, [media?.url]);

  if (!media) return null;

  const handleLoaded = () => setLoading(false);
  const handleError = () => {
    setLoading(false);
    setFailed(true);
  };

  return (
    <Modal
      visible
      animationType="fade"
      onRequestClose={onClose} // Android back button
      statusBarTranslucent
    >
      <StatusBar hidden />
      <SafeAreaView style={styles.overlay} edges={["top", "bottom"]}>
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={onClose}
          accessibilityLabel="Close preview"
        >
          <Ionicons name="close" size={30} color="#fff" />
        </TouchableOpacity>

        <View style={styles.content}>
          {failed ? (
            <Text style={styles.errorText}>Could not load this file.</Text>
          ) : media.type === "video" ? (
            <Video
              source={{ uri: media.url }}
              style={styles.media}
              resizeMode="contain"
              controls
              onLoad={handleLoaded}
              onError={handleError}
            />
          ) : (
            <Image
              source={{ uri: media.url }}
              style={styles.media}
              resizeMode="contain"
              onLoad={handleLoaded}
              onError={handleError}
            />
          )}
          {loading && !failed && (
            <ActivityIndicator style={styles.loader} size="large" color="#fff" />
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
};

export default MediaViewerModal;

import { useTheme } from "../../../../constant/ThemeContext";
import React, { memo, useCallback, useMemo } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  Linking,
} from "react-native";
import { toast } from "sonner-native";
import {
  CHAT_COLORS,
  formatTime,
  getDeliveryTick,
  getStaffName,
} from "../../../../utils/whatsappChat";
import Ionicons from "react-native-vector-icons/Ionicons";

const stylesFor = theme => StyleSheet.create({
  rowBase: { flexDirection: "row", paddingHorizontal: 12, marginVertical: 3 },
  bubble: {
    maxWidth: "80%",
    padding: 10,
    borderRadius: 17,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  meta: { fontSize: 11, color: theme.secondary, marginBottom: 2 },
  metaBold: { fontWeight: "700" },
  image: { width: 220, height: 220, borderRadius: 8, marginVertical: 4 },
  attachment: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    padding: 8,
    marginVertical: 4,
    borderRadius: 8,
    backgroundColor: "rgba(0,0,0,0.05)",
  },
  attachmentText: { flex: 1, fontSize: 13, fontWeight: "700", color: theme.text },
  attachmentAction: { fontSize: 12, fontWeight: "700", color: theme.accent },
  body: { fontSize: 15, lineHeight: 21, color: theme.text },
  footer: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  time: { fontSize: 10, color: theme.secondary },
  tick: { fontSize: 11 },
  videoThumb: {
    width: 220,
    height: 160,
    borderRadius: 8,
    marginVertical: 4,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
  },
});
const MEDIA_PLACEHOLDERS = ["photo", "video"];


const MessageBubble = ({ message, onOpenMedia }) => {
  const { theme } = useTheme();
  const styles = useMemo(() => stylesFor(theme), [theme]);
  const isOutbound = message.direction === "OUTBOUND";
  const type = message.messageType?.toLowerCase();
  const hasMedia = Boolean(message.mediaUrl);


  const openUrl = useCallback(async (url) => {
    try {
      await Linking.openURL(url);
    } catch {
      toast.error("Could not open the link");
    }
  }, []);

  const bubbleStyle = useMemo(
    () => [
      styles.bubble,
      {
        borderBottomLeftRadius: isOutbound ? 17 : 4,
        borderBottomRightRadius: isOutbound ? 4 : 17,
        backgroundColor: isOutbound
          ? theme.accentSurface
          : theme.primary,
      },
    ],
    [isOutbound, theme, styles],
  );

  // Text/caption is shown for everything except location + audio (same rule as Dashboard).

  const isPlaceholderCaption =
    (type === "image" || type === "video") &&
    MEDIA_PLACEHOLDERS.includes(message.content?.trim().toLowerCase());

  const showText =
    type !== "location" &&
    type !== "audio" &&
    Boolean(message.content) &&
    !isPlaceholderCaption;


  return (
    <View
      style={[
        styles.rowBase,
        { justifyContent: isOutbound ? "flex-end" : "flex-start" },
      ]}
    >
      <View style={bubbleStyle}>
        {message.isAutomated && (
          <Text style={[styles.meta, styles.metaBold]}>🤖 Automated Bot</Text>
        )}
        {isOutbound && message.senderStaff && !message.isAutomated && (
          <Text style={styles.meta}>Staff: {getStaffName(message.senderStaff)}</Text>
        )}

        {type === "image" && hasMedia && (
          <TouchableOpacity
            onPress={() => onOpenMedia?.("image", message.mediaUrl)}
            accessibilityLabel="Open photo"
          >
            <Image source={{ uri: message.mediaUrl }} style={styles.image} resizeMode="cover" />
          </TouchableOpacity>
        )}

        {type === "video" && hasMedia && (
          <TouchableOpacity
            style={styles.videoThumb}
            onPress={() => onOpenMedia?.("video", message.mediaUrl)}
            accessibilityLabel="Play video"
          >
            <Ionicons name="play-circle" size={52} color="#fff" />
          </TouchableOpacity>
        )}

        {/* No audio lib in the Admin app: open the voice note in the system player. */}
        {type === "audio" && hasMedia && (
          <TouchableOpacity
            style={styles.attachment}
            onPress={() => openUrl(message.mediaUrl)}
            accessibilityLabel="Play voice note"
          >
            <Text style={styles.attachmentText}>🎤 Voice note</Text>
            <Text style={styles.attachmentAction}>Play</Text>
          </TouchableOpacity>
        )}

        {type === "document" && (
          <View style={styles.attachment}>
            <Text style={styles.attachmentText} numberOfLines={2}>
              📄 {message.content || "Document"}
            </Text>
            {hasMedia && (
              <TouchableOpacity onPress={() => openUrl(message.mediaUrl)}>
                <Text style={styles.attachmentAction}>Open</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {type === "location" && (
          <View style={styles.attachment}>
            <Text style={styles.attachmentText}>
              {message.content || "📍 Shared Location"}
            </Text>
            {hasMedia && (
              <TouchableOpacity onPress={() => openUrl(message.mediaUrl)}>
                <Text style={styles.attachmentAction}>Maps ↗</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {showText && <Text style={styles.body}>{message.content}</Text>}

        <View style={styles.footer}>
          <Text style={styles.time}>{formatTime(message.createdAt)}</Text>
          {isOutbound && (
            <Text
              style={[
                styles.tick,
                {
                  color:
                    message.status === "read"
                      ? CHAT_COLORS.read
                      : theme.secondary,
                },
              ]}
            >
              {getDeliveryTick(message.status)}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
};

export default memo(MessageBubble);

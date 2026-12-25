"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import { radiusTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
const MESSAGE_PLACEHOLDERS = [
  { key: "m1", own: false, width: "72%", height: 56 },
  { key: "m2", own: true, width: "58%", height: 44 },
  { key: "m3", own: false, width: "78%", height: 84 },
  { key: "m4", own: true, width: "48%", height: 40 },
] as const;
// #endregion

// #region MAIN RENDER
export const ChatRoomSkeleton = () => (
  <Box sx={styles.root}>
    <Box sx={styles.list}>
      <Box sx={styles.dayHeader}>
        <Skeleton
          variant="rounded"
          width={84}
          height={24}
          sx={styles.dayPill}
        />
      </Box>
      {MESSAGE_PLACEHOLDERS.map((item) =>
        item.own ? (
          <Box key={item.key} sx={styles.mineRow}>
            <Skeleton
              variant="rounded"
              width={item.width}
              height={item.height}
              sx={styles.bubble}
            />
          </Box>
        ) : (
          <Box key={item.key} sx={styles.otherColumn}>
            <Skeleton
              variant="text"
              width={72}
              height={14}
              sx={styles.senderName}
            />
            <Box sx={styles.otherRow}>
              <Skeleton
                variant="circular"
                width={sizeTokens.chatAvatarSize}
                height={sizeTokens.chatAvatarSize}
                sx={styles.avatar}
              />
              <Skeleton
                variant="rounded"
                width={item.width}
                height={item.height}
                sx={styles.bubble}
              />
            </Box>
          </Box>
        ),
      )}
    </Box>
    <Divider sx={styles.divider} />
    <Box sx={styles.composer}>
      <Box sx={styles.visibility}>
        <Skeleton
          variant="rounded"
          width={sizeTokens.iconSizeSmall}
          height={sizeTokens.iconSizeSmall}
        />
        <Skeleton variant="text" width={196} height={14} />
      </Box>
      <Skeleton
        variant="rounded"
        width="100%"
        height={sizeTokens.chatComposerHeight}
        sx={styles.composerBar}
      />
    </Box>
  </Box>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    flex: 1,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  list: {
    flex: 1,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    gap: 3,
    py: 2,
    overflow: "hidden",
  },
  dayHeader: {
    display: "flex",
    justifyContent: "center",
    py: 1.5,
  },
  dayPill: {
    borderRadius: `${radiusTokens.pill}px`,
  },
  mineRow: {
    display: "flex",
    justifyContent: "flex-end",
  },
  otherColumn: {
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  senderName: {
    ml: `${sizeTokens.chatAvatarSize + 8}px`,
  },
  otherRow: {
    display: "flex",
    alignItems: "flex-end",
    gap: 2,
  },
  avatar: {
    flexShrink: 0,
  },
  bubble: {
    borderRadius: `${radiusTokens.chatBubble}px`,
  },
  divider: {
    mx: -4,
  },
  composer: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
    pb: 4,
    flexShrink: 0,
  },
  visibility: {
    display: "flex",
    alignItems: "center",
    gap: 2,
  },
  composerBar: {
    borderRadius: `${radiusTokens.chatComposer}px`,
  },
});
// #endregion

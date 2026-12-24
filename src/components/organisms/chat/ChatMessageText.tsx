"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface ChatMessageTextProps {
  text: string;
  formatted?: boolean;
}
// #endregion

// #region MAIN RENDER
function createKeyTracker() {
  const counts = new Map<string, number>();
  return (prefix: string, value: string) => {
    const base = `${prefix}:${value}`;
    const count = (counts.get(base) ?? 0) + 1;
    counts.set(base, count);
    return `${base}:${count}`;
  };
}

function renderInline(line: string): ReactNode[] {
  const tokens = line
    .split(/(\*\*[^*]+\*\*|\*(?=\S)[^*\n]*\S\*)/g)
    .filter((token) => token.length > 0);
  const nextKey = createKeyTracker();

  return tokens.map((token) => {
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <Box key={nextKey("b", token)} component="strong" sx={styles.strong}>
          {token.slice(2, -2)}
        </Box>
      );
    }
    if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      return (
        <Box key={nextKey("i", token)} component="em">
          {token.slice(1, -1)}
        </Box>
      );
    }
    return token;
  });
}

export function ChatMessageText({
  text,
  formatted = false,
}: ChatMessageTextProps) {
  if (!formatted) {
    return (
      <Typography variant="body2" sx={styles.plain}>
        {text}
      </Typography>
    );
  }

  const lines = text.split(/\r?\n/);
  const nextKey = createKeyTracker();

  return (
    <Box sx={styles.formattedRoot}>
      {lines.map((rawLine) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <Box key={nextKey("sp", "")} sx={styles.spacer} />;
        }
        if (/^[-*_]{3,}$/.test(trimmed)) {
          return null;
        }
        const headingMatch = /^#{1,6}\s+(.+)$/.exec(trimmed);
        if (headingMatch) {
          return (
            <Typography
              key={nextKey("hd", trimmed)}
              variant="body2Semibold"
              sx={styles.line}
            >
              {renderInline(headingMatch[1])}
            </Typography>
          );
        }
        const bulletMatch = /^\s*[-*]\s+(.+)$/.exec(rawLine);
        if (bulletMatch) {
          return (
            <Box key={nextKey("li", trimmed)} sx={styles.bulletRow}>
              <Typography variant="body2" component="span" sx={styles.bullet}>
                •
              </Typography>
              <Typography variant="body2" sx={styles.bulletText}>
                {renderInline(bulletMatch[1])}
              </Typography>
            </Box>
          );
        }
        return (
          <Typography
            key={nextKey("p", rawLine)}
            variant="body2"
            sx={styles.line}
          >
            {renderInline(rawLine)}
          </Typography>
        );
      })}
    </Box>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  plain: {
    color: "inherit",
    overflowWrap: "anywhere",
    whiteSpace: "pre-wrap",
  },
  formattedRoot: {
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  spacer: {
    height: 6,
  },
  line: {
    color: "inherit",
    overflowWrap: "anywhere",
  },
  strong: {
    fontWeight: 600,
  },
  bulletRow: {
    display: "flex",
    alignItems: "flex-start",
    gap: 1.5,
  },
  bullet: {
    color: "inherit",
    flexShrink: 0,
  },
  bulletText: {
    color: "inherit",
    overflowWrap: "anywhere",
    flex: 1,
    minWidth: 0,
  },
});
// #endregion

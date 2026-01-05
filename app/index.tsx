import React, { useState } from "react";
import { ImageBackground, Pressable, StyleSheet, Text, TextInput, View, ActivityIndicator } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Directory, File, Paths } from "expo-file-system";
import * as MediaLibrary from "expo-media-library";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);

  const getTikTokVideoUrl = async (tiktokUrl: string): Promise<string | null> => {
    try {
      const res = await fetch("https://www.tikwm.com/api/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `url=${encodeURIComponent(tiktokUrl)}`,
      });
      const data = await res.json();
      if (data?.data?.play) return data.data.play;
      if (data?.data?.wmplay) return data.data.wmplay;
    } catch {}

    try {
      const res = await fetch(`https://ssstik.io/abc?url=dl&${new URLSearchParams({ url: tiktokUrl })}`);
      const html = await res.text();
      const match = html.match(/<a[^>]*href="([^"]*)"[^>]*>Download[^<]*<\/a>/i);
      if (match?.[1]) return match[1];
    } catch {}

    return null;
  };

  const pasteFromClipboard = async () => {
    const text = await Clipboard.getStringAsync();
    if (text) {
      setUrl(text);
      Toast.show({
        type: "info",
        text1: "Pegado",
        text2: "Link copiado desde el portapapeles",
        position: "top",
        visibilityTime: 1500,
      });
    }
  };

  const downloadToGallery = async () => {
    const u = url.trim();

    if (!u.startsWith("http")) {
      Toast.show({
        type: "error",
        text1: "Link inválido",
        text2: "Debe empezar por http o https",
        position: "top",
      });
      return;
    }

    try {
      setLoading(true);

      const perm = await MediaLibrary.requestPermissionsAsync(true, ["video"]);
      if (!perm.granted) {
        Toast.show({
          type: "error",
          text1: "Permiso requerido",
          text2: "Necesitas dar permiso para guardar en galería",
          position: "top",
        });
        return;
      }

      let downloadUrl = u;

      if (u.includes("tiktok.com") || u.includes("vm.tiktok.com")) {
        const extracted = await getTikTokVideoUrl(u);
        if (!extracted) {
          Toast.show({
            type: "error",
            text1: "Error al extraer",
            text2: "No se pudo obtener el video de TikTok",
            position: "top",
          });
          return;
        }
        downloadUrl = extracted;
      }

      const folder = new Directory(Paths.cache, "tuckdl");
      if (!folder.exists) {
        folder.create();
      }

      const filename = `tuckdl_${Date.now()}.mp4`;
      const destFile = new File(folder, filename);

      const downloadedFile = await File.downloadFileAsync(downloadUrl, destFile);
      const asset = await MediaLibrary.createAssetAsync(downloadedFile.uri);

      try {
        const albumName = "TuckDL";
        const existingAlbum = await MediaLibrary.getAlbumAsync(albumName);
        if (existingAlbum) {
          await MediaLibrary.addAssetsToAlbumAsync([asset], existingAlbum, false);
        } else {
          await MediaLibrary.createAlbumAsync(albumName, asset, false);
        }
      } catch {}

      Toast.show({
        type: "success",
        text1: "Descarga completada",
        text2: "Video guardado en tu galería",
        position: "top",
      });
      setUrl("");
    } catch (e: any) {
      Toast.show({
        type: "error",
        text1: "Error al descargar",
        text2: e?.message ?? "No se pudo completar la operación",
        position: "top",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground source={require("../assets/images/FondoTD.png")} style={styles.screen} resizeMode="cover">
      <StatusBar style="light" />

      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>TuckDL</Text>
          <Text style={styles.subtitle}>
            Descarga videos de TikTok sin marca de agua o archivos directos (.mp4)
          </Text>

          <View style={styles.inputContainer}>
            <TextInput
              value={url}
              onChangeText={setUrl}
              placeholder="https://tiktok.com/... o URL directa"
              placeholderTextColor="rgba(255,255,255,0.4)"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />
            <Pressable onPress={pasteFromClipboard} style={styles.pasteBtn}>
              <Text style={styles.pasteBtnText}>Pegar</Text>
            </Pressable>
          </View>

          <Pressable
            onPress={downloadToGallery}
            style={({ pressed }) => [styles.btn, pressed && { opacity: 0.8 }]}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="white" /> : <Text style={styles.btnText}>Descargar</Text>}
          </Pressable>
        </View>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.3)",
    padding: 18,
    justifyContent: "center",
  },
  card: {
    backgroundColor: "rgba(15, 23, 42, 0.85)",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    gap: 14,
  },
  title: { color: "white", fontSize: 32, fontWeight: "900", textAlign: "center", letterSpacing: 1 },
  subtitle: { color: "rgba(255,255,255,0.7)", fontSize: 13, textAlign: "center", lineHeight: 18 },
  inputContainer: { flexDirection: "row", alignItems: "center", gap: 8 },
  input: {
    flex: 1,
    backgroundColor: "rgba(11, 18, 32, 0.6)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    color: "white",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 14,
  },
  pasteBtn: {
    backgroundColor: "rgba(59, 130, 246, 0.7)",
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  pasteBtnText: { color: "white", fontSize: 13, fontWeight: "700" },
  btn: {
    backgroundColor: "rgba(59, 130, 246, 0.9)",
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  btnText: { color: "white", fontSize: 17, fontWeight: "800", letterSpacing: 0.5 },
});

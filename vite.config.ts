import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { cloudflare } from "@cloudflare/vite-plugin";
import UnoCSS from "unocss/vite";

export default defineConfig({
	plugins: [
		react(),
		cloudflare(),
		UnoCSS(),
	],
});

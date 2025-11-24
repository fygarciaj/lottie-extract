# Lottie Viewer Extension

A Chrome Extension to detect, download, and view Lottie animations (.lottie and .json) from any website.

## Features

- **Automatic Detection**: Detects Lottie files loaded by the page (via Fetch or XHR).
- **.lottie Support**: Automatically converts .lottie files (ZIP) to extract the animation JSON.
- **Sidebar Viewer**: View animations directly in the browser side panel.
- **Preview & Download**: Play animations and download the raw JSON.

## Installation

1. Clone or download this repository.
2. Open Chrome and go to `chrome://extensions/`.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked**.
5. Select the `ext-lottie` folder.

## Usage

1. Visit a website that uses Lottie animations (e.g., lottiefiles.com).
2. The extension will automatically detect loaded animations.
3. Click the extension icon in the toolbar to see the count.
4. Click **Open Sidebar** (or open the browser side panel and select "Lottie Viewer").
5. Click on a file in the list to preview it.
6. Use the **Download JSON** button to save the animation.

## Development

- `manifest.json`: Extension configuration (Manifest V3).
- `content.js`: Injects a script to intercept network requests.
- `background.js`: Handles file processing (unzipping .lottie) and storage.
- `sidebar/`: UI for the side panel.
- `lib/`: External libraries (JSZip, Lottie-web).

## Build

To package the extension for distribution:

1. Install dependencies:

   ```bash
   npm install
   ```

2. Run the build script:

   ```bash
   npm run build
   ```

   This will create a `dist/` folder and an `extension.zip` file ready for the Chrome Web Store.

## License

MIT

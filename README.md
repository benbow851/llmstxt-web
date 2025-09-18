# LLMs.txt Generator - NerdOptimize

A modern web application for generating `llms.txt` files from websites with automatic sitemap detection. This tool creates structured documentation perfect for training or fine-tuning language models with your website content.

## ✨ Features

- 🌐 **Auto Sitemap Detection**: Automatically finds sitemap.xml from any website URL
- 🎯 **Smart URL Processing**: Handles both website URLs and direct sitemap URLs
- 📄 **Flexible Content Generation**: Choose between summary or full content mode
- 🔄 **Title Processing**: Regex-based title cleaning and replacement
- 📋 **Copy & Download**: Easy copying to clipboard and file download
- ⚡ **Concurrent Processing**: Configurable concurrency for faster processing
- 📱 **Responsive Design**: Beautiful UI that works on all devices
- 🎨 **NerdOptimize Branding**: Custom design with brand identity

## 🚀 Quick Start

### Prerequisites

- Node.js 16+ 
- npm or yarn

### Installation

1. Clone or download this repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm start
   ```

4. Open your browser to `http://localhost:3000`

## 🚀 GitHub Deployment

### Deploy to GitHub Pages

1. **Fork or Clone this Repository**
   ```bash
   git clone https://github.com/yourusername/llmstxt-web.git
   cd llmstxt-web
   ```

2. **Enable GitHub Pages**
   - Go to your repository settings
   - Navigate to "Pages" section
   - Select "GitHub Actions" as source
   - The workflow will automatically deploy on push to main branch

3. **Access Your Application**
   - Your app will be available at: `https://yourusername.github.io/llmstxt-web`
   - The GitHub Actions workflow handles the deployment automatically

### Manual Deployment Steps

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/yourusername/llmstxt-web.git
   git push -u origin main
   ```

2. **Enable GitHub Actions**
   - Go to repository → Actions tab
   - Enable GitHub Actions if prompted
   - The deployment workflow will run automatically

## 🎯 How It Works

### Auto Sitemap Detection

The application automatically detects sitemaps by trying these common paths:

- `/sitemap.xml`
- `/sitemap_index.xml`
- `/sitemap.php`
- `/sitemap.asp`
- `/sitemaps.xml`
- `/sitemap/`
- `/wp-sitemap.xml`

### Usage

1. **Enter Website URL**: Just type any website URL (e.g., `https://nerdoptimize.com`)
2. **Auto Detection**: The system will automatically find and use the sitemap
3. **Customize Options**: Set title, description, and other preferences
4. **Generate**: Click "Generate LLMs.txt" to create your documentation
5. **Copy/Download**: Use the result as needed

### Supported Input Types

- **Website URLs**: `https://nerdoptimize.com` (auto-detects sitemap)
- **Direct Sitemap URLs**: `https://nerdoptimize.com/sitemap.xml`

## 🎨 Brand Identity

This application features the NerdOptimize brand identity:

- **Primary Color**: #00D4FF (Bright Blue)
- **Background**: #1D252D (Dark Blue-Gray)
- **Banner**: Custom Generative AI banner image
- **Typography**: Modern, clean fonts
- **UI**: Glass-morphism design with subtle animations

## 📋 API Endpoints

### POST /api/generate

Generate llms.txt content from a website or sitemap.

**Request Body:**
```json
{
  "sitemapUrl": "https://nerdoptimize.com",
  "title": "Documentation",
  "description": "Generated documentation",
  "replaceTitle": ["s/\\| MySite//"],
  "concurrency": 5,
  "fullContent": false
}
```

**Response:**
```json
{
  "success": true,
  "content": "# Documentation\n\n> Generated documentation\n\n...",
  "sitemapUrl": "https://nerdoptimize.com/sitemap.xml",
  "stats": {
    "totalUrls": 150,
    "processedUrls": 120,
    "sections": 8
  }
}
```

### POST /api/detect-sitemap

Detect sitemap URL from a website URL.

**Request Body:**
```json
{
  "websiteUrl": "https://nerdoptimize.com"
}
```

**Response:**
```json
{
  "success": true,
  "sitemapUrl": "https://nerdoptimize.com/sitemap.xml",
  "found": true
}
```

## 🚀 Deployment

### Heroku

1. Create a `Procfile`:
   ```
   web: node server.js
   ```

2. Deploy to Heroku:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   heroku create your-app-name
   git push heroku main
   ```

### Vercel

1. Install Vercel CLI:
   ```bash
   npm i -g vercel
   ```

2. Deploy:
   ```bash
   vercel
   ```

### Docker

1. Build and run:
   ```bash
   docker build -t llmstxt-web .
   docker run -p 3000:3000 llmstxt-web
   ```

## 🔧 Configuration

### Environment Variables

- `PORT`: Server port (default: 3000)
- `NODE_ENV`: Environment (development/production)

### Customization

- **Colors**: Modify CSS variables in `public/styles.css`
- **Branding**: Update banner image and colors
- **Sitemap Paths**: Add more paths in `server.js`

## 📱 Responsive Design

The application is fully responsive and works on:

- Desktop computers
- Tablets
- Mobile phones
- All modern browsers

## 🎯 Use Cases

- **Content Creators**: Generate training data for AI models
- **Developers**: Create documentation from existing websites
- **SEO Professionals**: Analyze website structure and content
- **AI Researchers**: Prepare datasets for language model training

## 🔍 Examples

### Basic Usage
```
Input: https://nerdoptimize.com
Output: Complete llms.txt with all pages
```

### Custom Title
```
Input: https://nerdoptimize.com
Title: "NerdOptimize Documentation"
Output: Customized documentation
```

### Full Content Mode
```
Input: https://nerdoptimize.com
Full Content: ✓
Output: Complete markdown content for each page
```

## 🛠️ Development

### Project Structure

```
├── server.js              # Express server with API
├── package.json           # Dependencies and scripts
├── public/                # Frontend files
│   ├── index.html         # Main HTML page
│   ├── styles.css         # NerdOptimize branded CSS
│   └── script.js          # Frontend JavaScript with auto-detection
├── Dockerfile             # Docker configuration
├── docker-compose.yml     # Docker Compose setup
└── README.md              # This file
```

### Adding Features

1. **Backend**: Modify `server.js` to add new API endpoints
2. **Frontend**: Update `public/index.html`, `public/styles.css`, or `public/script.js`
3. **Dependencies**: Add new packages to `package.json`

## 🐛 Troubleshooting

### Common Issues

1. **No Sitemap Found**: Ensure the website has a sitemap.xml file
2. **CORS Errors**: The server includes CORS middleware
3. **Timeout Errors**: Increase concurrency or check network connection
4. **Memory Issues**: Reduce concurrency for large sitemaps

### Performance Tips

- Use appropriate concurrency levels (5-10 for most sites)
- Consider using full content mode only when needed
- Monitor server resources for large sitemaps

## 📄 License

MIT License - see LICENSE file for details

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 🙏 Acknowledgments

- Based on the [llmstxt](https://github.com/dotenvx/llmstxt) project
- NerdOptimize brand identity and design
- Community feedback and contributions

---

**Made with ❤️ by NerdOptimize**
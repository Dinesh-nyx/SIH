# Free Storage Alternatives to Google Cloud Storage

This document outlines free alternatives to Google Cloud Storage for storing your landslide risk forecast data.

## 🆓 Free Storage Options

### 1. Local File Storage (Recommended for Development)
- **Cost**: FREE
- **Storage**: Unlimited (limited by your disk space)
- **Best for**: Development, testing, small deployments
- **Setup**: Already configured by default

**Usage:**
```bash
# Files are automatically stored in data/storage/forecasts/
python scripts/create_geotiff.py
node scripts/fetch_forecast.js
```

**Directory Structure:**
```
data/
├── storage/
│   └── forecasts/
│       ├── forecast_20241201.tif
│       ├── forecast_20241202.tif
│       └── ...
```

### 2. GitHub Releases (Recommended for Sharing)
- **Cost**: FREE
- **Storage**: Up to 2GB per repository
- **Best for**: Sharing data, version control, public access
- **Setup**: Requires GitHub token

**Setup:**
1. Create a GitHub Personal Access Token with `repo` permissions
2. Set environment variables:
   ```bash
   export GITHUB_REPO_OWNER=your-username
   export GITHUB_REPO_NAME=your-repo
   export GITHUB_TOKEN=your-github-token
   ```
3. Upload files:
   ```bash
   python scripts/upload_to_github.py
   ```

**Benefits:**
- Public download URLs
- Version control
- 2GB free storage
- Easy sharing

### 3. Git LFS (Large File Storage)
- **Cost**: FREE (1GB on GitHub)
- **Storage**: 1GB free, then paid
- **Best for**: Version-controlled large files
- **Setup**: Requires Git LFS

**Setup:**
```bash
# Install Git LFS
git lfs install

# Track GeoTIFF files
git lfs track "*.tif"
git lfs track "*.tiff"

# Add and commit
git add .gitattributes
git add data/*.tif
git commit -m "Add GeoTIFF files with LFS"
git push
```

### 4. Cloudflare R2 (Free Tier)
- **Cost**: FREE (10GB storage, 1M requests/month)
- **Storage**: 10GB free
- **Best for**: Production applications
- **Setup**: S3-compatible API

**Setup:**
1. Create Cloudflare R2 bucket
2. Get API credentials
3. Use S3-compatible libraries

### 5. AWS S3 (Free Tier)
- **Cost**: FREE (5GB storage, 20,000 requests/month)
- **Storage**: 5GB free for 12 months
- **Best for**: Production applications
- **Setup**: AWS account required

## 🔄 Migration from Google Cloud Storage

The project has been updated to use local storage by default. Here's what changed:

### Before (Google Cloud Storage):
```python
# Required paid Google Cloud Storage
upload_to_gcs(filepath, bucket_name)
```

### After (Local Storage):
```python
# Free local storage
upload_to_local_storage(filepath)
```

### Environment Variables:
```bash
# OLD (deprecated)
GCS_BUCKET_NAME=your-bucket
GOOGLE_APPLICATION_CREDENTIALS=path/to/service-account.json

# NEW (free alternatives)
LOCAL_STORAGE_DIR=data/storage
GITHUB_REPO_OWNER=your-username
GITHUB_REPO_NAME=your-repo
GITHUB_TOKEN=your-github-token
```

## 📊 Storage Comparison

| Solution | Cost | Storage | Setup | Best For |
|----------|------|---------|-------|----------|
| Local Storage | FREE | Unlimited | None | Development |
| GitHub Releases | FREE | 2GB | Easy | Sharing |
| Git LFS | FREE | 1GB | Medium | Version Control |
| Cloudflare R2 | FREE | 10GB | Medium | Production |
| AWS S3 | FREE | 5GB (12mo) | Medium | Production |
| Google Cloud Storage | PAID | Pay-per-use | Easy | Enterprise |

## 🚀 Quick Start

1. **Use Local Storage (Default)**:
   ```bash
   # No setup required - files stored locally
   python scripts/create_geotiff.py
   ```

2. **Use GitHub Releases**:
   ```bash
   # Set up GitHub token
   export GITHUB_TOKEN=your-token
   export GITHUB_REPO_OWNER=your-username
   export GITHUB_REPO_NAME=your-repo
   
   # Upload to GitHub
   python scripts/upload_to_github.py
   ```

3. **Use Git LFS**:
   ```bash
   # Install and configure Git LFS
   git lfs install
   git lfs track "*.tif"
   git add .gitattributes data/*.tif
   git commit -m "Add GeoTIFF files"
   git push
   ```

## 🔧 Configuration

All storage options are configured through environment variables. Copy `env.example` to `.env` and modify as needed:

```bash
cp env.example .env
# Edit .env with your preferred storage configuration
```

## 📝 Notes

- **Local storage** is the default and requires no setup
- **GitHub Releases** is great for sharing data publicly
- **Git LFS** is ideal for version-controlled large files
- **Cloudflare R2** and **AWS S3** are good for production applications
- **Google Cloud Storage** is deprecated in this project due to cost

Choose the option that best fits your needs and budget!

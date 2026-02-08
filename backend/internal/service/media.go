package service

import (
	"fmt"
	"io"
	"mime/multipart"
	"os"
	"path/filepath"
	"strings"

	"movie-editer/backend/internal/model"

	"github.com/google/uuid"
)

type MediaService struct {
	storageDir    string
	ffmpegService *FFmpegService
}

func NewMediaService(storageDir string, ffmpegService *FFmpegService) *MediaService {
	return &MediaService{
		storageDir:    storageDir,
		ffmpegService: ffmpegService,
	}
}

func (s *MediaService) Upload(projectID string, file multipart.File, header *multipart.FileHeader) (*model.MediaItem, error) {
	uploadDir := filepath.Join(s.storageDir, "uploads", projectID)
	if err := os.MkdirAll(uploadDir, 0755); err != nil {
		return nil, fmt.Errorf("failed to create upload directory: %w", err)
	}

	id := uuid.New().String()
	ext := filepath.Ext(header.Filename)
	filename := id + ext
	filePath := filepath.Join(uploadDir, filename)

	dst, err := os.Create(filePath)
	if err != nil {
		return nil, fmt.Errorf("failed to create file: %w", err)
	}
	defer dst.Close()

	if _, err := io.Copy(dst, file); err != nil {
		return nil, fmt.Errorf("failed to save file: %w", err)
	}

	mediaType := detectMediaType(ext)

	info, err := s.ffmpegService.GetMediaInfo(filePath)
	if err != nil {
		return nil, fmt.Errorf("failed to get media info: %w", err)
	}

	thumbnailDir := filepath.Join(s.storageDir, "projects", projectID, "cache", "thumbnails")
	if err := os.MkdirAll(thumbnailDir, 0755); err != nil {
		return nil, fmt.Errorf("failed to create thumbnail directory: %w", err)
	}
	thumbnailPath := filepath.Join(thumbnailDir, id+".jpg")
	if mediaType == model.MediaTypeVideo || mediaType == model.MediaTypeImage {
		_ = s.ffmpegService.ExtractThumbnail(filePath, thumbnailPath, 0)
	}

	media := &model.MediaItem{
		ID:         id,
		ProjectID:  projectID,
		Name:       header.Filename,
		Path:       filePath,
		Type:       mediaType,
		Duration:   info.Duration,
		Resolution: info.Resolution,
		Size:       header.Size,
		MimeType:   header.Header.Get("Content-Type"),
	}

	return media, nil
}

func (s *MediaService) GetThumbnailPath(projectID, mediaID string) string {
	return filepath.Join(s.storageDir, "projects", projectID, "cache", "thumbnails", mediaID+".jpg")
}

func (s *MediaService) GetFilePath(projectID, mediaID, ext string) string {
	return filepath.Join(s.storageDir, "uploads", projectID, mediaID+ext)
}

func (s *MediaService) Delete(projectID, mediaID string) error {
	uploadDir := filepath.Join(s.storageDir, "uploads", projectID)
	entries, err := os.ReadDir(uploadDir)
	if err != nil {
		return err
	}
	for _, entry := range entries {
		if strings.HasPrefix(entry.Name(), mediaID) {
			os.Remove(filepath.Join(uploadDir, entry.Name()))
		}
	}

	thumbnailPath := s.GetThumbnailPath(projectID, mediaID)
	os.Remove(thumbnailPath)

	return nil
}

func (s *MediaService) GetWaveform(filePath string, numSamples int) ([]float64, error) {
	return s.ffmpegService.ExtractWaveform(filePath, numSamples)
}

func (s *MediaService) GetPreviewPath(projectID, mediaID string) string {
	return filepath.Join(s.storageDir, "projects", projectID, "cache", "previews", mediaID+".mp4")
}

func (s *MediaService) GeneratePreview(projectID, mediaID, sourcePath string) (string, error) {
	previewDir := filepath.Join(s.storageDir, "projects", projectID, "cache", "previews")
	if err := os.MkdirAll(previewDir, 0755); err != nil {
		return "", fmt.Errorf("failed to create preview directory: %w", err)
	}

	outputPath := filepath.Join(previewDir, mediaID+".mp4")

	// キャッシュが既に存在する場合はスキップ
	if _, err := os.Stat(outputPath); err == nil {
		return outputPath, nil
	}

	if err := s.ffmpegService.GeneratePreview(sourcePath, outputPath, 640); err != nil {
		return "", err
	}

	return outputPath, nil
}

func detectMediaType(ext string) model.MediaType {
	ext = strings.ToLower(ext)
	switch ext {
	case ".mp4", ".mov", ".webm", ".avi", ".mkv":
		return model.MediaTypeVideo
	case ".mp3", ".wav", ".aac", ".ogg", ".flac":
		return model.MediaTypeAudio
	case ".png", ".jpg", ".jpeg", ".gif", ".bmp", ".webp":
		return model.MediaTypeImage
	default:
		return model.MediaTypeVideo
	}
}

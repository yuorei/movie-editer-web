package service

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"time"

	"movie-editer/backend/internal/model"

	"github.com/google/uuid"
)

type AutosaveService struct {
	storageDir string
}

func NewAutosaveService(storageDir string) *AutosaveService {
	return &AutosaveService{storageDir: storageDir}
}

func (s *AutosaveService) autosaveDir(projectID string) string {
	return filepath.Join(s.storageDir, "projects", projectID, "autosave")
}

func (s *AutosaveService) Autosave(projectID string, project *model.Project) (*model.AutosaveEntry, error) {
	dir := s.autosaveDir(projectID)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return nil, fmt.Errorf("failed to create autosave directory: %w", err)
	}

	entryID := uuid.New().String()
	now := time.Now()
	fileName := fmt.Sprintf("%s_%s.json", now.Format("20060102_150405"), entryID[:8])
	filePath := filepath.Join(dir, fileName)

	data, err := json.MarshalIndent(project, "", "  ")
	if err != nil {
		return nil, fmt.Errorf("failed to marshal project: %w", err)
	}

	if err := os.WriteFile(filePath, data, 0644); err != nil {
		return nil, fmt.Errorf("failed to write autosave: %w", err)
	}

	// Rotate: keep only the latest 3 autosaves
	s.rotate(projectID, 3)

	return &model.AutosaveEntry{
		ID:        entryID,
		ProjectID: projectID,
		Timestamp: now,
		FilePath:  filePath,
	}, nil
}

func (s *AutosaveService) GetHistory(projectID string) ([]model.AutosaveEntry, error) {
	dir := s.autosaveDir(projectID)
	entries, err := os.ReadDir(dir)
	if err != nil {
		if os.IsNotExist(err) {
			return []model.AutosaveEntry{}, nil
		}
		return nil, err
	}

	var result []model.AutosaveEntry
	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}
		info, err := entry.Info()
		if err != nil {
			continue
		}
		result = append(result, model.AutosaveEntry{
			ID:        entry.Name(),
			ProjectID: projectID,
			Timestamp: info.ModTime(),
			FilePath:  filepath.Join(dir, entry.Name()),
		})
	}

	sort.Slice(result, func(i, j int) bool {
		return result[i].Timestamp.After(result[j].Timestamp)
	})

	return result, nil
}

func (s *AutosaveService) Restore(projectID string, filePath string) (*model.Project, error) {
	data, err := os.ReadFile(filePath)
	if err != nil {
		return nil, fmt.Errorf("failed to read autosave file: %w", err)
	}

	var project model.Project
	if err := json.Unmarshal(data, &project); err != nil {
		return nil, fmt.Errorf("failed to unmarshal autosave: %w", err)
	}

	project.ID = projectID
	return &project, nil
}

func (s *AutosaveService) rotate(projectID string, keep int) {
	dir := s.autosaveDir(projectID)
	entries, err := os.ReadDir(dir)
	if err != nil {
		return
	}

	type fileInfo struct {
		name    string
		modTime time.Time
	}
	var files []fileInfo
	for _, e := range entries {
		if e.IsDir() {
			continue
		}
		info, err := e.Info()
		if err != nil {
			continue
		}
		files = append(files, fileInfo{name: e.Name(), modTime: info.ModTime()})
	}

	sort.Slice(files, func(i, j int) bool {
		return files[i].modTime.After(files[j].modTime)
	})

	for i := keep; i < len(files); i++ {
		os.Remove(filepath.Join(dir, files[i].name))
	}
}

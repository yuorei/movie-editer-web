package service

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"time"

	"movie-editer/backend/internal/model"

	"github.com/google/uuid"
)

type ProjectService struct {
	storageDir string
}

func NewProjectService(storageDir string) *ProjectService {
	return &ProjectService{storageDir: storageDir}
}

func (s *ProjectService) projectDir(id string) string {
	return filepath.Join(s.storageDir, "projects", id)
}

func (s *ProjectService) projectFile(id string) string {
	return filepath.Join(s.projectDir(id), "project.json")
}

func (s *ProjectService) Create(req model.CreateProjectRequest) (*model.Project, error) {
	id := uuid.New().String()
	now := time.Now()

	resolution := req.Resolution
	if resolution.Width == 0 {
		resolution = model.Resolution{Width: 1920, Height: 1080}
	}
	fps := req.FPS
	if fps == 0 {
		fps = 30
	}

	project := &model.Project{
		ID:        id,
		Version:   "1.0",
		Name:      req.Name,
		CreatedAt: now,
		UpdatedAt: now,
		Settings: model.ProjectSettings{
			Resolution: resolution,
			FPS:        fps,
			Duration:   0,
		},
		Media: []model.MediaItem{},
		Timeline: model.Timeline{
			Tracks: []model.Track{
				{ID: uuid.New().String(), Name: "トラック 1", Clips: []model.Clip{}, Muted: false, Solo: false},
				{ID: uuid.New().String(), Name: "トラック 2", Type: "audio", Clips: []model.Clip{}, Muted: false, Solo: false},
				{ID: uuid.New().String(), Name: "トラック 3", Clips: []model.Clip{}, Muted: false, Solo: false},
			},
		},
	}

	dir := s.projectDir(id)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return nil, fmt.Errorf("failed to create project directory: %w", err)
	}
	if err := os.MkdirAll(filepath.Join(dir, "cache", "thumbnails"), 0755); err != nil {
		return nil, fmt.Errorf("failed to create cache directory: %w", err)
	}

	if err := s.saveProject(project); err != nil {
		return nil, err
	}

	return project, nil
}

func (s *ProjectService) Get(id string) (*model.Project, error) {
	data, err := os.ReadFile(s.projectFile(id))
	if err != nil {
		return nil, fmt.Errorf("project not found: %w", err)
	}

	var project model.Project
	if err := json.Unmarshal(data, &project); err != nil {
		return nil, fmt.Errorf("failed to parse project: %w", err)
	}

	return &project, nil
}

func (s *ProjectService) Update(id string, project *model.Project) (*model.Project, error) {
	project.UpdatedAt = time.Now()
	if err := s.saveProject(project); err != nil {
		return nil, err
	}
	return project, nil
}

func (s *ProjectService) Delete(id string) error {
	dir := s.projectDir(id)
	return os.RemoveAll(dir)
}

func (s *ProjectService) List() ([]model.Project, error) {
	projectsDir := filepath.Join(s.storageDir, "projects")
	if err := os.MkdirAll(projectsDir, 0755); err != nil {
		return nil, err
	}

	entries, err := os.ReadDir(projectsDir)
	if err != nil {
		return nil, err
	}

	var projects []model.Project
	for _, entry := range entries {
		if !entry.IsDir() {
			continue
		}
		project, err := s.Get(entry.Name())
		if err != nil {
			continue
		}
		projects = append(projects, *project)
	}

	return projects, nil
}

func (s *ProjectService) Save(id string, project *model.Project) error {
	project.UpdatedAt = time.Now()
	return s.saveProject(project)
}

func (s *ProjectService) saveProject(project *model.Project) error {
	data, err := json.MarshalIndent(project, "", "  ")
	if err != nil {
		return fmt.Errorf("failed to marshal project: %w", err)
	}
	return os.WriteFile(s.projectFile(project.ID), data, 0644)
}

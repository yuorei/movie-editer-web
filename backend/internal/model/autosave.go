package model

import "time"

type AutosaveEntry struct {
	ID        string    `json:"id"`
	ProjectID string    `json:"project_id"`
	Timestamp time.Time `json:"timestamp"`
	FilePath  string    `json:"file_path"`
}

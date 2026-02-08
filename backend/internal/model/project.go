package model

import "time"

type Resolution struct {
	Width  int `json:"width"`
	Height int `json:"height"`
}

type ProjectSettings struct {
	Resolution Resolution `json:"resolution"`
	FPS        int        `json:"fps"`
	Duration   float64    `json:"duration"`
}

type Project struct {
	ID        string          `json:"id"`
	Version   string          `json:"version"`
	Name      string          `json:"name"`
	CreatedAt time.Time       `json:"created_at"`
	UpdatedAt time.Time       `json:"updated_at"`
	Settings  ProjectSettings `json:"settings"`
	Media     []MediaItem     `json:"media"`
	Timeline  Timeline        `json:"timeline"`
}

type CreateProjectRequest struct {
	Name       string     `json:"name" binding:"required"`
	Resolution Resolution `json:"resolution"`
	FPS        int        `json:"fps"`
}

package model

type MediaType string

const (
	MediaTypeVideo MediaType = "video"
	MediaTypeAudio MediaType = "audio"
	MediaTypeImage MediaType = "image"
)

type MediaItem struct {
	ID         string     `json:"id"`
	ProjectID  string     `json:"project_id"`
	Name       string     `json:"name"`
	Path       string     `json:"path"`
	Type       MediaType  `json:"type"`
	Duration   float64    `json:"duration"`
	Resolution Resolution `json:"resolution,omitempty"`
	Size       int64      `json:"size"`
	MimeType   string     `json:"mime_type"`
}

type MediaInfo struct {
	Duration   float64    `json:"duration"`
	Resolution Resolution `json:"resolution"`
	Codec      string     `json:"codec"`
	Bitrate    int64      `json:"bitrate"`
	FPS        float64    `json:"fps"`
}

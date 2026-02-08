package model

type ExportFormat string

const (
	ExportFormatMP4  ExportFormat = "mp4"
	ExportFormatWebM ExportFormat = "webm"
)

type ExportRequest struct {
	ProjectID  string       `json:"project_id" binding:"required"`
	Resolution Resolution   `json:"resolution"`
	Format     ExportFormat `json:"format"`
	FPS        int          `json:"fps"`
	Bitrate    int          `json:"bitrate,omitempty"`
}

type ExportStatus struct {
	ID       string  `json:"id"`
	Status   string  `json:"status"`
	Progress float64 `json:"progress"`
	FilePath string  `json:"file_path,omitempty"`
	Error    string  `json:"error,omitempty"`
}

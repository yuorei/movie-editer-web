package handler

import (
	"encoding/json"
	"net/http"
	"os"
	"path/filepath"

	"movie-editer/backend/internal/model"
	"movie-editer/backend/internal/service"
	"movie-editer/backend/internal/ws"

	"github.com/gin-gonic/gin"
)

type ExportHandler struct {
	exportService *service.ExportService
	hub           *ws.Hub
}

func NewExportHandler(exportService *service.ExportService, hub *ws.Hub) *ExportHandler {
	return &ExportHandler{
		exportService: exportService,
		hub:           hub,
	}
}

func (h *ExportHandler) Export(c *gin.Context) {
	var req model.ExportRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	go func() {
		progressMsg := func(progress float64) {
			msg, _ := json.Marshal(map[string]interface{}{
				"type":       "export_progress",
				"project_id": req.ProjectID,
				"progress":   progress,
			})
			h.hub.Broadcast(msg)
		}

		result, err := h.exportService.Export(req, progressMsg)
		if err != nil {
			msg, _ := json.Marshal(map[string]interface{}{
				"type":       "export_error",
				"project_id": req.ProjectID,
				"error":      err.Error(),
			})
			h.hub.Broadcast(msg)
			return
		}

		msg, _ := json.Marshal(map[string]interface{}{
			"type":       "export_complete",
			"project_id": req.ProjectID,
			"file_path":  result.FilePath,
		})
		h.hub.Broadcast(msg)
	}()

	c.JSON(http.StatusAccepted, gin.H{
		"message": "export started",
	})
}

func (h *ExportHandler) Download(c *gin.Context) {
	id := c.Param("id")
	// Look for export files
	exportDir := "./storage/exports"
	filePath := ""

	// Search for the export file with the given ID
	for _, ext := range []string{".mp4", ".webm"} {
		candidates := []string{
			exportDir + "/" + id + ext,
		}
		for _, path := range candidates {
			if _, err := os.Stat(path); err == nil {
				filePath = path
				break
			}
		}
		if filePath != "" {
			break
		}
	}

	if filePath == "" {
		// Search in project subdirectories
		entries, err := os.ReadDir(exportDir)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": "export not found"})
			return
		}
		for _, entry := range entries {
			if entry.IsDir() {
				for _, ext := range []string{".mp4", ".webm"} {
					candidate := filepath.Join(exportDir, entry.Name(), id+ext)
					if _, err := os.Stat(candidate); err == nil {
						filePath = candidate
						break
					}
				}
				if filePath != "" {
					break
				}
			}
		}
	}

	if filePath == "" {
		c.JSON(http.StatusNotFound, gin.H{"error": "export not found"})
		return
	}

	fileName := filepath.Base(filePath)
	c.Header("Content-Disposition", "attachment; filename="+fileName)
	c.File(filePath)
}

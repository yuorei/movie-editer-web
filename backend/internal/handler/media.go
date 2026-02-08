package handler

import (
	"net/http"
	"os"

	"movie-editer/backend/internal/service"

	"github.com/gin-gonic/gin"
)

type MediaHandler struct {
	mediaService   *service.MediaService
	projectService *service.ProjectService
}

func NewMediaHandler(mediaService *service.MediaService, projectService *service.ProjectService) *MediaHandler {
	return &MediaHandler{
		mediaService:   mediaService,
		projectService: projectService,
	}
}

func (h *MediaHandler) Upload(c *gin.Context) {
	projectID := c.PostForm("project_id")
	if projectID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "project_id is required"})
		return
	}

	project, err := h.projectService.Get(projectID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "project not found"})
		return
	}

	file, header, err := c.Request.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "file is required"})
		return
	}
	defer file.Close()

	media, err := h.mediaService.Upload(projectID, file, header)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	project.Media = append(project.Media, *media)
	if _, err := h.projectService.Update(projectID, project); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to update project"})
		return
	}

	c.JSON(http.StatusCreated, media)
}

func (h *MediaHandler) Get(c *gin.Context) {
	mediaID := c.Param("id")
	projectID := c.Query("project_id")
	if projectID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "project_id is required"})
		return
	}

	project, err := h.projectService.Get(projectID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "project not found"})
		return
	}

	for _, media := range project.Media {
		if media.ID == mediaID {
			c.JSON(http.StatusOK, media)
			return
		}
	}

	c.JSON(http.StatusNotFound, gin.H{"error": "media not found"})
}

func (h *MediaHandler) GetThumbnail(c *gin.Context) {
	mediaID := c.Param("id")
	projectID := c.Query("project_id")
	if projectID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "project_id is required"})
		return
	}

	thumbnailPath := h.mediaService.GetThumbnailPath(projectID, mediaID)
	if _, err := os.Stat(thumbnailPath); os.IsNotExist(err) {
		c.JSON(http.StatusNotFound, gin.H{"error": "thumbnail not found"})
		return
	}

	c.File(thumbnailPath)
}

func (h *MediaHandler) GetFile(c *gin.Context) {
	mediaID := c.Param("id")
	projectID := c.Query("project_id")
	if projectID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "project_id is required"})
		return
	}

	project, err := h.projectService.Get(projectID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "project not found"})
		return
	}

	for _, media := range project.Media {
		if media.ID == mediaID {
			c.File(media.Path)
			return
		}
	}

	c.JSON(http.StatusNotFound, gin.H{"error": "media not found"})
}

func (h *MediaHandler) GetWaveform(c *gin.Context) {
	mediaID := c.Param("id")
	projectID := c.Query("project_id")
	if projectID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "project_id is required"})
		return
	}

	project, err := h.projectService.Get(projectID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "project not found"})
		return
	}

	var filePath string
	for _, media := range project.Media {
		if media.ID == mediaID {
			filePath = media.Path
			break
		}
	}

	if filePath == "" {
		c.JSON(http.StatusNotFound, gin.H{"error": "media not found"})
		return
	}

	samples, err := h.mediaService.GetWaveform(filePath, 500)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"samples": samples})
}

func (h *MediaHandler) GetPreview(c *gin.Context) {
	mediaID := c.Param("id")
	projectID := c.Query("project_id")
	if projectID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "project_id is required"})
		return
	}

	project, err := h.projectService.Get(projectID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "project not found"})
		return
	}

	var sourcePath string
	for _, media := range project.Media {
		if media.ID == mediaID {
			sourcePath = media.Path
			break
		}
	}

	if sourcePath == "" {
		c.JSON(http.StatusNotFound, gin.H{"error": "media not found"})
		return
	}

	previewPath, err := h.mediaService.GeneratePreview(projectID, mediaID, sourcePath)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.File(previewPath)
}

func (h *MediaHandler) Validate(c *gin.Context) {
	projectID := c.Query("project_id")
	if projectID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "project_id is required"})
		return
	}

	project, err := h.projectService.Get(projectID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "project not found"})
		return
	}

	type MissingMedia struct {
		ID   string `json:"id"`
		Name string `json:"name"`
		Path string `json:"path"`
	}

	var missing []MissingMedia
	for _, media := range project.Media {
		if _, err := os.Stat(media.Path); os.IsNotExist(err) {
			missing = append(missing, MissingMedia{
				ID:   media.ID,
				Name: media.Name,
				Path: media.Path,
			})
		}
	}

	c.JSON(http.StatusOK, gin.H{"missing": missing})
}

func (h *MediaHandler) Delete(c *gin.Context) {
	mediaID := c.Param("id")
	projectID := c.Query("project_id")
	if projectID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "project_id is required"})
		return
	}

	if err := h.mediaService.Delete(projectID, mediaID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	project, err := h.projectService.Get(projectID)
	if err == nil {
		filtered := make([]interface{}, 0)
		_ = filtered
		newMedia := make([]interface{}, 0)
		_ = newMedia

		var updatedMedia []interface{}
		_ = updatedMedia

		// Remove media from project
		var remaining = project.Media[:0]
		for _, m := range project.Media {
			if m.ID != mediaID {
				remaining = append(remaining, m)
			}
		}
		project.Media = remaining
		h.projectService.Update(projectID, project)
	}

	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

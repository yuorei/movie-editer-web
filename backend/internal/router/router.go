package router

import (
	"movie-editer/backend/internal/handler"
	"movie-editer/backend/internal/middleware"

	"github.com/gin-gonic/gin"
)

func Setup(
	projectHandler *handler.ProjectHandler,
	mediaHandler *handler.MediaHandler,
	processHandler *handler.ProcessHandler,
	exportHandler *handler.ExportHandler,
	wsHandler *handler.WebSocketHandler,
) *gin.Engine {
	r := gin.Default()

	r.Use(middleware.CORS())

	r.GET("/api/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})

	api := r.Group("/api")
	{
		projects := api.Group("/projects")
		{
			projects.GET("", projectHandler.List)
			projects.POST("", projectHandler.Create)
			projects.GET("/recent", projectHandler.GetRecent)
			projects.GET("/:id", projectHandler.Get)
			projects.PUT("/:id", projectHandler.Update)
			projects.DELETE("/:id", projectHandler.Delete)
			projects.POST("/:id/save", projectHandler.Save)
			projects.POST("/:id/autosave", projectHandler.Autosave)
			projects.GET("/:id/history", projectHandler.GetHistory)
			projects.POST("/:id/restore", projectHandler.RestoreAutosave)
		}

		media := api.Group("/media")
		{
			media.POST("/upload", mediaHandler.Upload)
			media.GET("/validate", mediaHandler.Validate)
			media.GET("/:id", mediaHandler.Get)
			media.GET("/:id/thumbnail", mediaHandler.GetThumbnail)
			media.GET("/:id/file", mediaHandler.GetFile)
			media.GET("/:id/waveform", mediaHandler.GetWaveform)
			media.GET("/:id/preview", mediaHandler.GetPreview)
			media.DELETE("/:id", mediaHandler.Delete)
		}

		process := api.Group("/process")
		{
			process.POST("/trim", processHandler.Trim)
			process.POST("/effect", processHandler.Effect)
			process.POST("/transition", processHandler.Transition)
			process.POST("/chromakey", processHandler.ChromaKey)
			process.POST("/audio", processHandler.Audio)
			process.POST("/text", processHandler.Text)
			process.POST("/equalizer", processHandler.Equalizer)
			process.POST("/noise-removal", processHandler.NoiseRemoval)
			process.POST("/normalize", processHandler.Normalize)
			process.POST("/mask", processHandler.Mask)
			process.POST("/pip", processHandler.Pip)
		}

		api.POST("/export", exportHandler.Export)
		api.GET("/export/:id/download", exportHandler.Download)
	}

	r.GET("/ws", wsHandler.Handle)

	return r
}

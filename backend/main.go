package main

import (
	"log"
	"os"

	"movie-editer/backend/internal/config"
	"movie-editer/backend/internal/handler"
	"movie-editer/backend/internal/router"
	"movie-editer/backend/internal/service"
	"movie-editer/backend/internal/ws"
)

func main() {
	cfg := config.New()

	if err := os.MkdirAll(cfg.StorageDir, 0755); err != nil {
		log.Fatalf("Failed to create storage directory: %v", err)
	}

	hub := ws.NewHub()
	go hub.Run()

	ffmpegService := service.NewFFmpegService()
	projectService := service.NewProjectService(cfg.StorageDir)
	mediaService := service.NewMediaService(cfg.StorageDir, ffmpegService)
	exportService := service.NewExportService(cfg.StorageDir, projectService)
	recentService := service.NewRecentService()
	autosaveService := service.NewAutosaveService(cfg.StorageDir)

	processService := service.NewProcessService(cfg.StorageDir, ffmpegService, projectService)

	projectHandler := handler.NewProjectHandler(projectService, recentService, autosaveService)
	mediaHandler := handler.NewMediaHandler(mediaService, projectService)
	processHandler := handler.NewProcessHandler(processService)
	exportHandler := handler.NewExportHandler(exportService, hub)
	wsHandler := handler.NewWebSocketHandler(hub)

	r := router.Setup(projectHandler, mediaHandler, processHandler, exportHandler, wsHandler)

	log.Printf("Server starting on %s", cfg.Port)
	if err := r.Run(cfg.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}

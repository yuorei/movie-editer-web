package service

import (
	"fmt"
	"os/exec"

	"movie-editer/backend/internal/model"
)

type ProcessService struct {
	storageDir     string
	ffmpegService  *FFmpegService
	projectService *ProjectService
}

func NewProcessService(storageDir string, ffmpegService *FFmpegService, projectService *ProjectService) *ProcessService {
	return &ProcessService{
		storageDir:     storageDir,
		ffmpegService:  ffmpegService,
		projectService: projectService,
	}
}

func (s *ProcessService) Trim(req model.TrimRequest) error {
	project, err := s.projectService.Get(req.ProjectID)
	if err != nil {
		return err
	}

	for _, track := range project.Timeline.Tracks {
		for i, clip := range track.Clips {
			if clip.ID == req.ClipID {
				track.Clips[i].TrimStart = req.Start
				track.Clips[i].TrimEnd = req.End
				return s.projectService.Save(req.ProjectID, project)
			}
		}
	}
	return fmt.Errorf("clip not found: %s", req.ClipID)
}

func (s *ProcessService) ApplyEffect(req model.EffectRequest) error {
	project, err := s.projectService.Get(req.ProjectID)
	if err != nil {
		return err
	}

	for _, track := range project.Timeline.Tracks {
		for i, clip := range track.Clips {
			if clip.ID == req.ClipID {
				track.Clips[i].Effects = append(track.Clips[i].Effects, req.Effect)
				return s.projectService.Save(req.ProjectID, project)
			}
		}
	}
	return fmt.Errorf("clip not found: %s", req.ClipID)
}

func (s *ProcessService) ApplyTransition(req model.TransitionRequest) error {
	project, err := s.projectService.Get(req.ProjectID)
	if err != nil {
		return err
	}

	// Find the clip that matches clip_a_id and add the transition
	for _, track := range project.Timeline.Tracks {
		for i, clip := range track.Clips {
			if clip.ID == req.Transition.ClipAID {
				track.Clips[i].Transitions = append(track.Clips[i].Transitions, req.Transition)
				return s.projectService.Save(req.ProjectID, project)
			}
		}
	}
	return fmt.Errorf("clip not found: %s", req.Transition.ClipAID)
}

func (s *ProcessService) ChromaKey(req model.ChromaKeyRequest) error {
	project, err := s.projectService.Get(req.ProjectID)
	if err != nil {
		return err
	}

	chromaEffect := model.Effect{
		ID:      req.ClipID + "_chromakey",
		Type:    model.EffectChromaKey,
		Enabled: true,
		Parameters: map[string]any{
			"color":      req.Color,
			"similarity": req.Similarity,
			"blend":      req.Blend,
		},
	}

	for _, track := range project.Timeline.Tracks {
		for i, clip := range track.Clips {
			if clip.ID == req.ClipID {
				track.Clips[i].Effects = append(track.Clips[i].Effects, chromaEffect)
				return s.projectService.Save(req.ProjectID, project)
			}
		}
	}
	return fmt.Errorf("clip not found: %s", req.ClipID)
}

func (s *ProcessService) ProcessAudio(req model.AudioProcessRequest) error {
	project, err := s.projectService.Get(req.ProjectID)
	if err != nil {
		return err
	}

	for _, track := range project.Timeline.Tracks {
		for i, clip := range track.Clips {
			if clip.ID == req.ClipID {
				track.Clips[i].Volume = req.Volume
				track.Clips[i].FadeIn = req.FadeIn
				track.Clips[i].FadeOut = req.FadeOut
				return s.projectService.Save(req.ProjectID, project)
			}
		}
	}
	return fmt.Errorf("clip not found: %s", req.ClipID)
}

func (s *ProcessService) RenderText(req model.TextRenderRequest) error {
	project, err := s.projectService.Get(req.ProjectID)
	if err != nil {
		return err
	}

	for _, track := range project.Timeline.Tracks {
		for i, clip := range track.Clips {
			if clip.ID == req.ClipID {
				track.Clips[i].TextOverlays = append(track.Clips[i].TextOverlays, req.TextOverlay)
				return s.projectService.Save(req.ProjectID, project)
			}
		}
	}
	return fmt.Errorf("clip not found: %s", req.ClipID)
}

func (s *ProcessService) ApplyEqualizer(req model.EqualizerRequest) error {
	project, err := s.projectService.Get(req.ProjectID)
	if err != nil {
		return err
	}

	for _, track := range project.Timeline.Tracks {
		for i, clip := range track.Clips {
			if clip.ID == req.ClipID {
				track.Clips[i].EQBands = req.Bands
				return s.projectService.Save(req.ProjectID, project)
			}
		}
	}
	return fmt.Errorf("clip not found: %s", req.ClipID)
}

func (s *ProcessService) ApplyNoiseRemoval(req model.NoiseRemovalRequest) error {
	project, err := s.projectService.Get(req.ProjectID)
	if err != nil {
		return err
	}

	for _, track := range project.Timeline.Tracks {
		for i, clip := range track.Clips {
			if clip.ID == req.ClipID {
				track.Clips[i].NoiseRemoval = req.Strength
				return s.projectService.Save(req.ProjectID, project)
			}
		}
	}
	return fmt.Errorf("clip not found: %s", req.ClipID)
}

func (s *ProcessService) ApplyNormalize(req model.NormalizeRequest) error {
	project, err := s.projectService.Get(req.ProjectID)
	if err != nil {
		return err
	}

	for _, track := range project.Timeline.Tracks {
		for i, clip := range track.Clips {
			if clip.ID == req.ClipID {
				track.Clips[i].NormalizeLevel = req.TargetLevel
				return s.projectService.Save(req.ProjectID, project)
			}
		}
	}
	return fmt.Errorf("clip not found: %s", req.ClipID)
}

func (s *ProcessService) ApplyMask(req model.MaskRequest) error {
	project, err := s.projectService.Get(req.ProjectID)
	if err != nil {
		return err
	}

	for _, track := range project.Timeline.Tracks {
		for i, clip := range track.Clips {
			if clip.ID == req.ClipID {
				track.Clips[i].Mask = &req.Mask
				return s.projectService.Save(req.ProjectID, project)
			}
		}
	}
	return fmt.Errorf("clip not found: %s", req.ClipID)
}

func (s *ProcessService) ApplyPip(req model.PipRequest) error {
	project, err := s.projectService.Get(req.ProjectID)
	if err != nil {
		return err
	}

	for _, track := range project.Timeline.Tracks {
		for i, clip := range track.Clips {
			if clip.ID == req.ClipID {
				track.Clips[i].Pip = &req.Pip
				return s.projectService.Save(req.ProjectID, project)
			}
		}
	}
	return fmt.Errorf("clip not found: %s", req.ClipID)
}

// CheckFFmpeg verifies ffmpeg is available
func (s *ProcessService) CheckFFmpeg() error {
	_, err := exec.LookPath("ffmpeg")
	return err
}

package service

import (
	"bufio"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"

	"movie-editer/backend/internal/model"

	"github.com/google/uuid"
)

type ExportService struct {
	storageDir     string
	projectService *ProjectService
}

func NewExportService(storageDir string, projectService *ProjectService) *ExportService {
	return &ExportService{
		storageDir:     storageDir,
		projectService: projectService,
	}
}

type ProgressCallback func(progress float64)

func (s *ExportService) Export(req model.ExportRequest, onProgress ProgressCallback) (*model.ExportStatus, error) {
	project, err := s.projectService.Get(req.ProjectID)
	if err != nil {
		return nil, fmt.Errorf("project not found: %w", err)
	}

	exportID := uuid.New().String()
	exportDir := filepath.Join(s.storageDir, "exports", req.ProjectID)
	if err := os.MkdirAll(exportDir, 0755); err != nil {
		return nil, fmt.Errorf("failed to create export directory: %w", err)
	}

	format := req.Format
	if format == "" {
		format = model.ExportFormatMP4
	}
	outputPath := filepath.Join(exportDir, exportID+"."+string(format))

	resolution := req.Resolution
	if resolution.Width == 0 {
		resolution = project.Settings.Resolution
	}
	fps := req.FPS
	if fps == 0 {
		fps = project.Settings.FPS
	}

	args, totalDuration, err := s.buildFFmpegArgs(project, outputPath, resolution, fps, format, req.Bitrate)
	if err != nil {
		return nil, err
	}

	cmd := exec.Command("ffmpeg", args...)
	stderr, err := cmd.StderrPipe()
	if err != nil {
		return nil, fmt.Errorf("failed to get stderr: %w", err)
	}

	if err := cmd.Start(); err != nil {
		return nil, fmt.Errorf("ffmpeg failed to start: %w", err)
	}

	timeRegex := regexp.MustCompile(`time=(\d+):(\d+):(\d+\.\d+)`)
	scanner := bufio.NewScanner(stderr)
	scanner.Split(scanFFmpegOutput)

	for scanner.Scan() {
		line := scanner.Text()
		matches := timeRegex.FindStringSubmatch(line)
		if len(matches) == 4 {
			hours, _ := strconv.ParseFloat(matches[1], 64)
			minutes, _ := strconv.ParseFloat(matches[2], 64)
			seconds, _ := strconv.ParseFloat(matches[3], 64)
			currentTime := hours*3600 + minutes*60 + seconds
			if totalDuration > 0 {
				progress := currentTime / totalDuration
				if progress > 1 {
					progress = 1
				}
				if onProgress != nil {
					onProgress(progress)
				}
			}
		}
	}

	if err := cmd.Wait(); err != nil {
		return nil, fmt.Errorf("ffmpeg export failed: %w", err)
	}

	return &model.ExportStatus{
		ID:       exportID,
		Status:   "completed",
		Progress: 1.0,
		FilePath: outputPath,
	}, nil
}

// calculateTotalTimelineDuration returns the maximum end time across all clips in all tracks.
func calculateTotalTimelineDuration(tracks []model.Track) float64 {
	var maxEnd float64
	for _, track := range tracks {
		for _, clip := range track.Clips {
			if clip.End > maxEnd {
				maxEnd = clip.End
			}
		}
	}
	return maxEnd
}

func (s *ExportService) buildFFmpegArgs(project *model.Project, outputPath string, resolution model.Resolution, fps int, format model.ExportFormat, bitrate int) ([]string, float64, error) {
	if len(project.Timeline.Tracks) == 0 {
		return nil, 0, fmt.Errorf("no tracks in timeline")
	}

	// Collect all clips from all video/audio tracks
	type clipInfo struct {
		clip  model.Clip
		media *model.MediaItem
	}

	mediaMap := make(map[string]*model.MediaItem)
	for i := range project.Media {
		mediaMap[project.Media[i].ID] = &project.Media[i]
	}

	var videoClips []clipInfo
	var audioClips []clipInfo

	for _, track := range project.Timeline.Tracks {
		if track.Muted {
			continue
		}
		for _, clip := range track.Clips {
			if clip.MediaID == "" {
				continue
			}
			media, ok := mediaMap[clip.MediaID]
			if !ok {
				continue
			}
			ci := clipInfo{clip: clip, media: media}
			if media.Type == "video" || media.Type == "image" {
				videoClips = append(videoClips, ci)
			}
			if media.Type == "audio" || media.Type == "video" {
				audioClips = append(audioClips, ci)
			}
		}
	}

	if len(videoClips) == 0 {
		// Fall back to first track
		track := project.Timeline.Tracks[0]
		for _, clip := range track.Clips {
			media, ok := mediaMap[clip.MediaID]
			if !ok {
				continue
			}
			videoClips = append(videoClips, clipInfo{clip: clip, media: media})
			audioClips = append(audioClips, clipInfo{clip: clip, media: media})
		}
	}

	if len(videoClips) == 0 {
		return nil, 0, fmt.Errorf("no clips in timeline")
	}

	// Sort clips by timeline start position
	sort.Slice(videoClips, func(i, j int) bool {
		return videoClips[i].clip.Start < videoClips[j].clip.Start
	})
	sort.Slice(audioClips, func(i, j int) bool {
		return audioClips[i].clip.Start < audioClips[j].clip.Start
	})

	// Calculate total timeline duration (max end of all clips across all tracks)
	totalDuration := calculateTotalTimelineDuration(project.Timeline.Tracks)
	if totalDuration <= 0 {
		return nil, 0, fmt.Errorf("timeline has zero duration")
	}

	var args []string
	var filterParts []string

	// Add media file inputs
	inputMap := make(map[string]int)
	inputIndex := 0
	for _, ci := range videoClips {
		if _, exists := inputMap[ci.media.ID]; !exists {
			args = append(args, "-i", ci.media.Path)
			inputMap[ci.media.ID] = inputIndex
			inputIndex++
		}
	}
	for _, ci := range audioClips {
		if _, exists := inputMap[ci.media.ID]; !exists {
			args = append(args, "-i", ci.media.Path)
			inputMap[ci.media.ID] = inputIndex
			inputIndex++
		}
	}

	// --- Generate base video (black or transparent) ---
	isWebM := format == model.ExportFormatWebM
	if isWebM {
		filterParts = append(filterParts,
			fmt.Sprintf("color=c=black@0.0:s=%dx%d:d=%.3f:r=%d,format=yuva420p[base]",
				resolution.Width, resolution.Height, totalDuration, fps))
	} else {
		filterParts = append(filterParts,
			fmt.Sprintf("color=c=black:s=%dx%d:d=%.3f:r=%d[base]",
				resolution.Width, resolution.Height, totalDuration, fps))
	}

	// --- Generate base silent audio ---
	filterParts = append(filterParts,
		fmt.Sprintf("anullsrc=r=48000:cl=stereo,atrim=0:%.3f[abase]", totalDuration))

	// --- Process each video clip and overlay onto base ---
	currentVideoLabel := "base"
	for i, ci := range videoClips {
		clip := ci.clip
		idx := inputMap[ci.media.ID]

		speed := clip.Speed
		if speed <= 0 {
			speed = 1
		}

		// Video: trim + setpts + effects + scale + pad
		vFilter := fmt.Sprintf("[%d:v]trim=start=%.3f:end=%.3f,setpts=PTS-STARTPTS", idx, clip.TrimStart, clip.TrimEnd)

		if speed != 1 {
			vFilter += fmt.Sprintf(",setpts=%.4f*PTS", 1.0/speed)
		}

		// Apply effects
		for _, effect := range clip.Effects {
			if !effect.Enabled {
				continue
			}
			ef := BuildEffectFilter(effect, ",")
			if ef != "" {
				vFilter += ef
			}
		}

		// Apply mask filter
		if clip.Mask != nil {
			mf := BuildMaskFilter(*clip.Mask, resolution.Width, resolution.Height)
			if mf != "" {
				vFilter += "," + mf
			}
		}

		vFilter += fmt.Sprintf(",scale=%d:%d:force_original_aspect_ratio=decrease,pad=%d:%d:(ow-iw)/2:(oh-ih)/2",
			resolution.Width, resolution.Height, resolution.Width, resolution.Height)

		if isWebM {
			vFilter += ",format=yuva420p"
		}

		vFilter += fmt.Sprintf("[clip%d]", i)
		filterParts = append(filterParts, vFilter)

		// Overlay clip onto base at the correct timeline position
		nextLabel := fmt.Sprintf("tmp%d", i)
		filterParts = append(filterParts,
			fmt.Sprintf("[%s][clip%d]overlay=enable='between(t,%.3f,%.3f)':eof_action=pass[%s]",
				currentVideoLabel, i, clip.Start, clip.End, nextLabel))
		currentVideoLabel = nextLabel
	}

	// Final video output label
	videoOutLabel := currentVideoLabel

	// --- Process audio clips with adelay and mix ---
	audioOutLabel := "abase"
	if len(audioClips) > 0 {
		var audioLabels []string
		for i, ci := range audioClips {
			clip := ci.clip
			idx := inputMap[ci.media.ID]

			speed := clip.Speed
			if speed <= 0 {
				speed = 1
			}
			trimDuration := (clip.TrimEnd - clip.TrimStart) / speed

			aFilter := fmt.Sprintf("[%d:a]atrim=start=%.3f:end=%.3f,asetpts=PTS-STARTPTS", idx, clip.TrimStart, clip.TrimEnd)

			if speed != 1 {
				aFilter += fmt.Sprintf(",atempo=%.4f", speed)
			}

			vol := clip.Volume
			if vol <= 0 {
				vol = 1
			}
			if vol != 1 {
				aFilter += fmt.Sprintf(",volume=%.2f", vol)
			}

			if clip.FadeIn > 0 {
				aFilter += fmt.Sprintf(",afade=t=in:d=%.2f", clip.FadeIn)
			}
			if clip.FadeOut > 0 {
				aFilter += fmt.Sprintf(",afade=t=out:st=%.2f:d=%.2f", trimDuration-clip.FadeOut, clip.FadeOut)
			}

			// Apply equalizer
			eqFilter := BuildEQFilter(clip.EQBands)
			if eqFilter != "" {
				aFilter += "," + eqFilter
			}

			// Apply noise removal
			nrFilter := BuildNoiseRemovalFilter(clip.NoiseRemoval)
			if nrFilter != "" {
				aFilter += "," + nrFilter
			}

			// Apply normalization
			normFilter := BuildNormalizeFilter(clip.NormalizeLevel)
			if normFilter != "" {
				aFilter += "," + normFilter
			}

			// Add delay to position audio at the correct timeline position
			delayMs := int(clip.Start * 1000)
			if delayMs > 0 {
				aFilter += fmt.Sprintf(",adelay=%d|%d", delayMs, delayMs)
			}

			label := fmt.Sprintf("[aclip%d]", i)
			aFilter += label
			filterParts = append(filterParts, aFilter)
			audioLabels = append(audioLabels, label)
		}

		// Mix all audio clips with the base silence
		mixInputs := "[abase]"
		for _, label := range audioLabels {
			mixInputs += label
		}
		filterParts = append(filterParts,
			fmt.Sprintf("%samix=inputs=%d:duration=first:dropout_transition=0[outa]",
				mixInputs, len(audioLabels)+1))
		audioOutLabel = "outa"
	}

	// === テキストオーバーレイ収集 ===
	type textOverlayInfo struct {
		overlay  model.TextOverlay
		absStart float64
		absEnd   float64
	}
	var allTextOverlays []textOverlayInfo

	// ケースA: ビデオクリップ上のテキスト（clip.Start基準）
	for _, ci := range videoClips {
		clip := ci.clip
		speed := clip.Speed
		if speed <= 0 {
			speed = 1
		}
		clipDuration := (clip.TrimEnd - clip.TrimStart) / speed

		for _, overlay := range clip.TextOverlays {
			absStart := clip.Start + overlay.StartTime
			absEnd := clip.Start + overlay.EndTime
			if overlay.StartTime == 0 && overlay.EndTime == 0 {
				absEnd = clip.Start + clipDuration
			}
			allTextOverlays = append(allTextOverlays, textOverlayInfo{overlay, absStart, absEnd})
		}
	}

	// ケースB: テキスト専用クリップ（clip.Start基準）
	for _, track := range project.Timeline.Tracks {
		if track.Muted {
			continue
		}
		for _, clip := range track.Clips {
			if clip.MediaID != "" || len(clip.TextOverlays) == 0 {
				continue
			}
			clipDuration := clip.End - clip.Start
			for _, overlay := range clip.TextOverlays {
				absStart := clip.Start + overlay.StartTime
				absEnd := clip.Start + overlay.EndTime
				if overlay.StartTime == 0 && overlay.EndTime == 0 {
					absEnd = clip.Start + clipDuration
				}
				allTextOverlays = append(allTextOverlays, textOverlayInfo{overlay, absStart, absEnd})
			}
		}
	}

	// === drawtextフィルターチェーン ===
	for i, ti := range allTextOverlays {
		nextLabel := fmt.Sprintf("txt%d", i)
		dtFilter := BuildTextOverlayFilter(ti.overlay, ti.absStart, ti.absEnd)
		filterParts = append(filterParts,
			fmt.Sprintf("[%s]%s[%s]", videoOutLabel, dtFilter, nextLabel))
		videoOutLabel = nextLabel
	}

	filterComplex := strings.Join(filterParts, ";")

	args = append(args,
		"-filter_complex", filterComplex,
		"-map", fmt.Sprintf("[%s]", videoOutLabel),
		"-map", fmt.Sprintf("[%s]", audioOutLabel),
		"-r", fmt.Sprintf("%d", fps),
	)

	// Codec settings based on format
	if isWebM {
		args = append(args, "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-c:a", "libopus")
	} else {
		args = append(args, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac")
	}

	// Add bitrate if specified
	if bitrate > 0 {
		args = append(args, "-b:v", fmt.Sprintf("%dk", bitrate))
	}

	args = append(args, "-y", outputPath)

	return args, totalDuration, nil
}

func scanFFmpegOutput(data []byte, atEOF bool) (advance int, token []byte, err error) {
	if atEOF && len(data) == 0 {
		return 0, nil, nil
	}
	for i := 0; i < len(data); i++ {
		if data[i] == '\r' || data[i] == '\n' {
			return i + 1, data[:i], nil
		}
	}
	if atEOF {
		return len(data), data, nil
	}
	return 0, nil, nil
}

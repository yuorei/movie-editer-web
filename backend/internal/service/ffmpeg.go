package service

import (
	"encoding/json"
	"fmt"
	"math"
	"os"
	"os/exec"
	"runtime"
	"strconv"
	"strings"

	"movie-editer/backend/internal/model"
)

type FFmpegService struct{}

func NewFFmpegService() *FFmpegService {
	return &FFmpegService{}
}

type ffprobeOutput struct {
	Format  ffprobeFormat   `json:"format"`
	Streams []ffprobeStream `json:"streams"`
}

type ffprobeFormat struct {
	Duration string `json:"duration"`
	Size     string `json:"size"`
	BitRate  string `json:"bit_rate"`
}

type ffprobeStream struct {
	CodecType  string `json:"codec_type"`
	CodecName  string `json:"codec_name"`
	Width      int    `json:"width"`
	Height     int    `json:"height"`
	RFrameRate string `json:"r_frame_rate"`
}

func (s *FFmpegService) GetMediaInfo(filePath string) (*model.MediaInfo, error) {
	cmd := exec.Command("ffprobe",
		"-v", "quiet",
		"-print_format", "json",
		"-show_format",
		"-show_streams",
		filePath,
	)

	output, err := cmd.Output()
	if err != nil {
		return nil, fmt.Errorf("ffprobe failed: %w", err)
	}

	var probe ffprobeOutput
	if err := json.Unmarshal(output, &probe); err != nil {
		return nil, fmt.Errorf("failed to parse ffprobe output: %w", err)
	}

	duration, _ := strconv.ParseFloat(probe.Format.Duration, 64)
	bitrate, _ := strconv.ParseInt(probe.Format.BitRate, 10, 64)

	info := &model.MediaInfo{
		Duration: duration,
		Bitrate:  bitrate,
	}

	for _, stream := range probe.Streams {
		if stream.CodecType == "video" {
			info.Resolution = model.Resolution{
				Width:  stream.Width,
				Height: stream.Height,
			}
			info.Codec = stream.CodecName
			info.FPS = parseFrameRate(stream.RFrameRate)
			break
		}
	}

	return info, nil
}

func (s *FFmpegService) ExtractThumbnail(inputPath, outputPath string, timeSeconds float64) error {
	timeStr := fmt.Sprintf("%.2f", timeSeconds)
	cmd := exec.Command("ffmpeg",
		"-ss", timeStr,
		"-i", inputPath,
		"-vframes", "1",
		"-q:v", "2",
		"-y",
		outputPath,
	)

	if err := cmd.Run(); err != nil {
		return fmt.Errorf("thumbnail extraction failed: %w", err)
	}

	return nil
}

// GeneratePreview generates a low-resolution preview video for faster playback
func (s *FFmpegService) GeneratePreview(inputPath, outputPath string, maxWidth int) error {
	if maxWidth <= 0 {
		maxWidth = 640
	}
	cmd := exec.Command("ffmpeg",
		"-i", inputPath,
		"-vf", fmt.Sprintf("scale='min(%d,iw)':-2", maxWidth),
		"-c:v", "libx264",
		"-preset", "ultrafast",
		"-crf", "28",
		"-c:a", "aac",
		"-b:a", "64k",
		"-movflags", "+faststart",
		"-y",
		outputPath,
	)

	if err := cmd.Run(); err != nil {
		return fmt.Errorf("preview generation failed: %w", err)
	}

	return nil
}

// BuildEffectFilter generates FFmpeg filter string for an effect
func BuildEffectFilter(effect model.Effect, streamLabel string) string {
	switch effect.Type {
	case model.EffectBrightness:
		val := getFloatParam(effect.Parameters, "value", 0)
		return fmt.Sprintf("%seq=brightness=%.2f", streamLabel, val)
	case model.EffectContrast:
		val := getFloatParam(effect.Parameters, "value", 1)
		return fmt.Sprintf("%seq=contrast=%.2f", streamLabel, val)
	case model.EffectSaturation:
		val := getFloatParam(effect.Parameters, "value", 1)
		return fmt.Sprintf("%seq=saturation=%.2f", streamLabel, val)
	case model.EffectSepia:
		return fmt.Sprintf("%scolorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131", streamLabel)
	case model.EffectMonochrome:
		return fmt.Sprintf("%shue=s=0", streamLabel)
	case model.EffectBlur:
		val := getFloatParam(effect.Parameters, "value", 5)
		return fmt.Sprintf("%sboxblur=%.0f", streamLabel, val)
	case model.EffectRotate:
		angle := getFloatParam(effect.Parameters, "angle", 0)
		return fmt.Sprintf("%srotate=%.4f", streamLabel, angle*3.14159/180)
	case model.EffectCrop:
		w := getFloatParam(effect.Parameters, "width", 0)
		h := getFloatParam(effect.Parameters, "height", 0)
		x := getFloatParam(effect.Parameters, "x", 0)
		y := getFloatParam(effect.Parameters, "y", 0)
		return fmt.Sprintf("%scrop=%.0f:%.0f:%.0f:%.0f", streamLabel, w, h, x, y)
	case model.EffectChromaKey:
		color := getStringParam(effect.Parameters, "color", "0x00FF00")
		similarity := getFloatParam(effect.Parameters, "similarity", 0.3)
		blend := getFloatParam(effect.Parameters, "blend", 0.1)
		return fmt.Sprintf("%schromakey=%s:%.2f:%.2f", streamLabel, color, similarity, blend)
	default:
		return ""
	}
}

// BuildTransitionFilter generates FFmpeg filter for a transition between two clips
func BuildTransitionFilter(transition model.Transition, labelA, labelB, outputLabel string) string {
	dur := transition.Duration
	switch transition.Type {
	case model.TransitionFade:
		return fmt.Sprintf("%s%sxfade=transition=fade:duration=%.2f:offset=0%s",
			labelA, labelB, dur, outputLabel)
	case model.TransitionDissolve:
		return fmt.Sprintf("%s%sxfade=transition=dissolve:duration=%.2f:offset=0%s",
			labelA, labelB, dur, outputLabel)
	case model.TransitionWipeLeft:
		return fmt.Sprintf("%s%sxfade=transition=wipeleft:duration=%.2f:offset=0%s",
			labelA, labelB, dur, outputLabel)
	case model.TransitionWipeRight:
		return fmt.Sprintf("%s%sxfade=transition=wiperight:duration=%.2f:offset=0%s",
			labelA, labelB, dur, outputLabel)
	case model.TransitionWipeUp:
		return fmt.Sprintf("%s%sxfade=transition=wipeup:duration=%.2f:offset=0%s",
			labelA, labelB, dur, outputLabel)
	case model.TransitionWipeDown:
		return fmt.Sprintf("%s%sxfade=transition=wipedown:duration=%.2f:offset=0%s",
			labelA, labelB, dur, outputLabel)
	case model.TransitionSlideLeft:
		return fmt.Sprintf("%s%sxfade=transition=slideleft:duration=%.2f:offset=0%s",
			labelA, labelB, dur, outputLabel)
	case model.TransitionSlideRight:
		return fmt.Sprintf("%s%sxfade=transition=slideright:duration=%.2f:offset=0%s",
			labelA, labelB, dur, outputLabel)
	case model.TransitionSlideUp:
		return fmt.Sprintf("%s%sxfade=transition=slideup:duration=%.2f:offset=0%s",
			labelA, labelB, dur, outputLabel)
	case model.TransitionSlideDown:
		return fmt.Sprintf("%s%sxfade=transition=slidedown:duration=%.2f:offset=0%s",
			labelA, labelB, dur, outputLabel)
	default:
		return fmt.Sprintf("%s%sxfade=transition=fade:duration=%.2f:offset=0%s",
			labelA, labelB, dur, outputLabel)
	}
}

// BuildChromaKeyFilter generates FFmpeg chromakey filter
func BuildChromaKeyFilter(color string, similarity, blend float64, inputLabel, outputLabel string) string {
	return fmt.Sprintf("%schromakey=%s:%.2f:%.2f%s", inputLabel, color, similarity, blend, outputLabel)
}

func parseFrameRate(rate string) float64 {
	parts := strings.Split(rate, "/")
	if len(parts) != 2 {
		return 0
	}
	num, _ := strconv.ParseFloat(parts[0], 64)
	den, _ := strconv.ParseFloat(parts[1], 64)
	if den == 0 {
		return 0
	}
	return num / den
}

func getFloatParam(params map[string]any, key string, defaultVal float64) float64 {
	v, ok := params[key]
	if !ok {
		return defaultVal
	}
	switch val := v.(type) {
	case float64:
		return val
	case int:
		return float64(val)
	case string:
		f, err := strconv.ParseFloat(val, 64)
		if err != nil {
			return defaultVal
		}
		return f
	default:
		return defaultVal
	}
}

func getStringParam(params map[string]any, key string, defaultVal string) string {
	v, ok := params[key]
	if !ok {
		return defaultVal
	}
	if s, ok := v.(string); ok {
		return s
	}
	return defaultVal
}

// containsNonASCII returns true if the string contains non-ASCII characters (e.g. CJK)
func containsNonASCII(s string) bool {
	for _, r := range s {
		if r > 127 {
			return true
		}
	}
	return false
}

// findCJKFont returns the path of a known CJK-capable system font
func findCJKFont() string {
	var fallbacks []string
	if runtime.GOOS == "darwin" {
		fallbacks = []string{
			"/System/Library/Fonts/ヒラギノ角ゴシック W3.ttc",
			"/System/Library/Fonts/ヒラギノ角ゴシック W4.ttc",
			"/System/Library/Fonts/ヒラギノ丸ゴ ProN W4.ttc",
			"/Library/Fonts/Arial Unicode.ttf",
			"/System/Library/Fonts/Supplemental/Arial Unicode.ttf",
			"/System/Library/Fonts/AppleSDGothicNeo.ttc",
		}
	} else {
		fallbacks = []string{
			"/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
			"/usr/share/fonts/noto-cjk/NotoSansCJK-Regular.ttc",
			"/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc",
			"/usr/share/fonts/OTF/NotoSansCJK-Regular.ttc",
		}
	}
	for _, path := range fallbacks {
		if _, err := os.Stat(path); err == nil {
			return path
		}
	}
	return ""
}

// resolveFontFile resolves a font to an actual font file path.
// If text contains non-ASCII (CJK etc.), a CJK-capable font is always used.
func resolveFontFile(fontFamily string, text string) string {
	// If text contains non-ASCII characters, always use a CJK-capable font
	if containsNonASCII(text) {
		if path := findCJKFont(); path != "" {
			return path
		}
	}

	// If a specific font family is requested, try fc-match to resolve it
	if fontFamily != "" {
		cmd := exec.Command("fc-match", "-f", "%{file}", fontFamily)
		if out, err := cmd.Output(); err == nil {
			path := strings.TrimSpace(string(out))
			if path != "" {
				if _, err := os.Stat(path); err == nil {
					return path
				}
			}
		}
	}

	// Default: use CJK font (supports Latin characters too)
	return findCJKFont()
}

// escapeDrawtext escapes special characters for FFmpeg drawtext filter
func escapeDrawtext(s string) string {
	s = strings.ReplaceAll(s, `\`, `\\`)
	s = strings.ReplaceAll(s, `'`, `'\\''`)
	s = strings.ReplaceAll(s, `:`, `\:`)
	s = strings.ReplaceAll(s, `%`, `%%`)
	return s
}

// cssColorToFFmpeg converts CSS hex color (#RRGGBB) to FFmpeg format (0xRRGGBB)
func cssColorToFFmpeg(color string) string {
	if strings.HasPrefix(color, "#") {
		return "0x" + color[1:]
	}
	return color
}

// BuildTextOverlayFilter generates FFmpeg drawtext filter for a text overlay
func BuildTextOverlayFilter(overlay model.TextOverlay, absStart, absEnd float64) string {
	text := escapeDrawtext(overlay.Text)
	fontsize := overlay.FontSize
	if fontsize <= 0 {
		fontsize = 48
	}

	x := fmt.Sprintf("(w*%.4f/100-text_w/2)", overlay.X)
	y := fmt.Sprintf("(h*%.4f/100-text_h/2)", overlay.Y)

	fontcolor := cssColorToFFmpeg(overlay.Color)
	if fontcolor == "" {
		fontcolor = "white"
	}

	filter := fmt.Sprintf("drawtext=text='%s':fontsize=%d:fontcolor=%s:x=%s:y=%s",
		text, fontsize, fontcolor, x, y)

	// Resolve font file path for proper CJK/Unicode rendering.
	// fontfile path is wrapped in single quotes, so only single quotes need escaping.
	fontFile := resolveFontFile(overlay.FontFamily, overlay.Text)
	if fontFile != "" {
		escaped := strings.ReplaceAll(fontFile, `'`, `'\\''`)
		filter += fmt.Sprintf(":fontfile='%s'", escaped)
	} else if overlay.FontFamily != "" {
		filter += fmt.Sprintf(":font='%s'", escapeDrawtext(overlay.FontFamily))
	}

	filter += fmt.Sprintf(":enable='between(t,%.3f,%.3f)'", absStart, absEnd)

	if overlay.BgColor != "" {
		filter += fmt.Sprintf(":box=1:boxcolor=%s:boxborderw=3", escapeDrawtext(cssColorToFFmpeg(overlay.BgColor)))
	} else {
		filter += ":shadowcolor=black@0.8:shadowx=1:shadowy=1"
	}

	return filter
}

// BuildEQFilter generates FFmpeg equalizer filter from EQ bands
func BuildEQFilter(bands []model.EQBand) string {
	if len(bands) == 0 {
		return ""
	}
	var parts []string
	for _, band := range bands {
		if band.Gain == 0 {
			continue
		}
		parts = append(parts, fmt.Sprintf("equalizer=f=%.0f:t=h:width=200:g=%.1f", band.Frequency, band.Gain))
	}
	if len(parts) == 0 {
		return ""
	}
	return strings.Join(parts, ",")
}

// BuildNoiseRemovalFilter generates FFmpeg noise removal filter
func BuildNoiseRemovalFilter(strength float64) string {
	if strength <= 0 {
		return ""
	}
	// afftdn: FFT-based noise reduction. nr controls noise reduction amount (0-97 dB)
	nr := strength * 40 // map 0-1 to 0-40 dB reduction
	return fmt.Sprintf("afftdn=nr=%.0f:nf=-25", nr)
}

// BuildNormalizeFilter generates FFmpeg loudness normalization filter
func BuildNormalizeFilter(targetLevel float64) string {
	if targetLevel == 0 {
		return ""
	}
	return fmt.Sprintf("loudnorm=I=%.1f:TP=-1.5:LRA=11", targetLevel)
}

// BuildMaskFilter generates an FFmpeg mask/crop filter
func BuildMaskFilter(mask model.Mask, inputWidth, inputHeight int) string {
	switch mask.Type {
	case "rectangle":
		w := mask.Width
		h := mask.Height
		x := mask.X
		y := mask.Y
		if mask.Invert {
			// For invert, we draw black over the selected area
			return fmt.Sprintf("drawbox=x=%.0f:y=%.0f:w=%.0f:h=%.0f:color=black:t=fill", x, y, w, h)
		}
		return fmt.Sprintf("crop=%.0f:%.0f:%.0f:%.0f", w, h, x, y)
	case "ellipse":
		cx := mask.X + mask.Width/2
		cy := mask.Y + mask.Height/2
		rx := mask.Width / 2
		ry := mask.Height / 2
		invert := "0"
		if mask.Invert {
			invert = "1"
		}
		feather := mask.Feather
		if feather <= 0 {
			feather = 1
		}
		// Use geq filter for elliptical mask
		return fmt.Sprintf("geq=lum='if(gt(pow((X-%.0f)/%.0f\\,2)+pow((Y-%.0f)/%.0f\\,2)\\,1)*%s+not(gt(pow((X-%.0f)/%.0f\\,2)+pow((Y-%.0f)/%.0f\\,2)\\,1))*not(%s)\\,0\\,lum(X\\,Y))':cb='if(gt(pow((X-%.0f)/%.0f\\,2)+pow((Y-%.0f)/%.0f\\,2)\\,1)*%s+not(gt(pow((X-%.0f)/%.0f\\,2)+pow((Y-%.0f)/%.0f\\,2)\\,1))*not(%s)\\,128\\,cb(X\\,Y))':cr='if(gt(pow((X-%.0f)/%.0f\\,2)+pow((Y-%.0f)/%.0f\\,2)\\,1)*%s+not(gt(pow((X-%.0f)/%.0f\\,2)+pow((Y-%.0f)/%.0f\\,2)\\,1))*not(%s)\\,128\\,cr(X\\,Y))'",
			cx, rx, cy, ry, invert, cx, rx, cy, ry, invert,
			cx, rx, cy, ry, invert, cx, rx, cy, ry, invert,
			cx, rx, cy, ry, invert, cx, rx, cy, ry, invert)
	default:
		return ""
	}
}

// ExtractWaveform extracts audio waveform data from a media file
func (s *FFmpegService) ExtractWaveform(inputPath string, numSamples int) ([]float64, error) {
	if numSamples <= 0 {
		numSamples = 200
	}
	// Use ffprobe to get duration first
	info, err := s.GetMediaInfo(inputPath)
	if err != nil {
		return nil, fmt.Errorf("failed to get media info: %w", err)
	}

	if info.Duration <= 0 {
		return nil, fmt.Errorf("invalid media duration")
	}

	// Use astats filter to get audio levels at regular intervals
	// Alternative: extract raw PCM and compute peaks
	cmd := exec.Command("ffmpeg",
		"-i", inputPath,
		"-ac", "1",
		"-filter:a", fmt.Sprintf("aresample=%d", numSamples),
		"-f", "f32le",
		"-acodec", "pcm_f32le",
		"-vn",
		"-y", "/dev/stdout",
	)

	output, err := cmd.Output()
	if err != nil {
		return nil, fmt.Errorf("waveform extraction failed: %w", err)
	}

	// Parse float32 samples from raw PCM
	samples := make([]float64, 0, numSamples)
	for i := 0; i+3 < len(output); i += 4 {
		bits := uint32(output[i]) | uint32(output[i+1])<<8 | uint32(output[i+2])<<16 | uint32(output[i+3])<<24
		val := float64(math.Float32frombits(bits))
		if val < 0 {
			val = -val
		}
		if val > 1 {
			val = 1
		}
		samples = append(samples, val)
	}

	// If we got more samples than requested, downsample by averaging
	if len(samples) > numSamples {
		downsampled := make([]float64, numSamples)
		bucketSize := float64(len(samples)) / float64(numSamples)
		for i := 0; i < numSamples; i++ {
			start := int(float64(i) * bucketSize)
			end := int(float64(i+1) * bucketSize)
			if end > len(samples) {
				end = len(samples)
			}
			var peak float64
			for j := start; j < end; j++ {
				if samples[j] > peak {
					peak = samples[j]
				}
			}
			downsampled[i] = peak
		}
		samples = downsampled
	}

	return samples, nil
}

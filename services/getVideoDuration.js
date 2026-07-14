const ffmpeg = require("fluent-ffmpeg");
const ffprobePath = require("ffprobe-static").path;

ffmpeg.setFfprobePath(ffprobePath);

function getVideoDuration(filePath) {
    return new Promise((resolve, reject) => {
        ffmpeg.ffprobe(filePath, (err, metadata) => {
            if (err) return reject(err);

            const durationInSeconds = Math.floor(metadata.format.duration);
            resolve(durationInSeconds);
        });
    });
}

module.exports = getVideoDuration;


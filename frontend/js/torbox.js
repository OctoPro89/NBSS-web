async function process_get_mylist() {
    const url = '/api/mylist';

    fetch(url, {
        method: 'GET'
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Network response failed');
        }
        return response.json();
    })
    .then(async (mylist) => {

        if (!mylist.success) {
            alert(`Failed to get mylist: ${mylist.detail}`);
            return;
        }

        if (!mylist.data || !mylist.data.length) {
            alert("No items in mylist");
            return;
        }

        for (let i = 0; i < mylist.data.length; ++i) {

            const torrent = mylist.data[i];

            const object = {
                id: torrent.id,
                title: torrent.name,
                year: "2014",
                category: "Anime",
                img: "Checkerboard.png",
                streamUrl: null,
                episodes: []
            };

            /*
            if (torrent.files) {
                for (let j = 0; j < torrent.files.length; ++j) {
                    const file = torrent.files[j];

                    object.episodes.push({
                        title: file.name !== "" ? file.name : `Torrent ID: ${file.id}`,
                        id: file.id,
                        url: null
                    });
                }
            }
            */

            if (torrent.files) {
                for (let j = 0; j < torrent.files.length; ++j) {
                    const file = torrent.files[j];

                    object.episodes.push({
                        title: file.name !== "" ? file.name : `Torrent ID: ${file.id}`,
                        id: file.id,
                        url: null
                    });
                }

                // Sort episodes naturally by numbers in the file name
                object.episodes.sort((a, b) => {
                    // Extract numbers from file names
                    const numA = a.title.match(/\d+/)?.[0] || 0;
                    const numB = b.title.match(/\d+/)?.[0] || 0;
                    return Number(numA) - Number(numB);
                });
            }

            mediaData.push(object);
        }

        updateCounts();
        renderCards();
    })
    .catch(error => {
        alert(`Error: ${error}`);
    });
}

async function request_dl_link(torrentId, fileId, forDownloadAll) {
    const res = await fetch(
        `/api/requestdl?torrent_id=${torrentId}&file_id=${fileId}`,
        {
            method: 'GET'
        }
    );

    const data = await res.json();

    if (!forDownloadAll) {
        if (!data.success) {
            data.error ? alert(`Error getting direct download link: ${data.error}`) : alert('Error getting direct download link');
        } else {
            navigator.clipboard.writeText(data.data);
            alert('Success! Copied direct download link to clipboard');
        }
    }

    console.log(data);
    return data;
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function downloadAll() {
    try {
        if (currentItem.episodes) {
            // Show episode list, hide main play button
            playBtn.style.display = 'none';
            openInNewTabBtn.style.display = 'none';
            for (let i = 0; i < currentItem.episodes.length; ++i) {
                console.log('loop')
                const ep = currentItem.episodes[i];
                const e = document.createElement('a');
                e.hidden = true;

                const val = await request_dl_link(currentItem.id, ep.id, true);
                console.log("got dl link")
                console.log(val);

                if (val.success) {
                    // e.href = val.data;
                    // // e.click();
                    // document.body.appendChild(e);
                    // e.click();
                    // e.remove();
                    window.open(val.data, "_blank");
                }

                // Kill time to avoid rate limits
                // Torbox rate limits to 5/sec per IP
                await sleep(500);
            };
        } else {
            const e = document.createElement('a');
            e.hidden = true;

            const val = await request_dl_link(currentItem.id, 0, true);

            if (val.success) {
                e.href = val.data;
                e.click();
            }
        }
    }
    catch (ex) {
        console.log("frick");
        console.log(ex);
    }
}
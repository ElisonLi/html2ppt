const fs = require('fs');
const path = require('path');

async function mergePptx(inputPaths, outputPath) {
  const JSZipModule = require('jszip');
  const JSZip = JSZipModule.default || JSZipModule;
  
  if (inputPaths.length === 0) throw new Error('No input files');
  if (inputPaths.length === 1) {
    fs.copyFileSync(inputPaths[0], outputPath);
    return;
  }
  
  // Load all PPTX files
  const zips = [];
  for (const p of inputPaths) {
    const data = fs.readFileSync(p);
    zips.push(await JSZip.loadAsync(data));
  }
  
  // Use first PPTX as base
  const baseZip = zips[0];
  
  // Parse base presentation.xml to get slide count and slideId list
  let presXml = await baseZip.file('ppt/presentation.xml').async('string');
  let baseSlideCount = 0;
  const slideIdMatches = presXml.match(/<p:sldIdLst>([\s\S]*?)<\/p:sldIdLst>/);
  if (slideIdMatches) {
    baseSlideCount = (slideIdMatches[1].match(/<p:sldId /g) || []).length;
  }
  
  // Parse base [Content_Types].xml
  let contentTypes = await baseZip.file('[Content_Types].xml').async('string');
  
  // Parse base presentation.xml.rels
  let presRels = await baseZip.file('ppt/_rels/presentation.xml.rels').async('string');
  
  // Get base slideMaster count
  const baseMasterMatches = presXml.match(/<p:sldMasterIdLst>([\s\S]*?)<\/p:sldMasterIdLst>/);
  const baseMasterCount = baseMasterMatches ? (baseMasterMatches[1].match(/<p:sldMasterId /g) || []).length : 1;
  
  // Get base slideLayout count from slideMaster1.xml.rels
  let baseLayoutCount = 0;
  const masterRels = await baseZip.file('ppt/slideMasters/_rels/slideMaster1.xml.rels').async('string');
  baseLayoutCount = (masterRels.match(/slideLayout/g) || []).length;
  
  // Track max IDs to avoid conflicts
  let maxSlideId = 256; // default start
  if (slideIdMatches) {
    const ids = slideIdMatches[1].match(/id="(\d+)"/g);
    if (ids) {
      ids.forEach(m => {
        const id = parseInt(m.match(/(\d+)/)[1]);
        if (id > maxSlideId) maxSlideId = id;
      });
    }
  }
  
  let maxRId = 0;
  const rIdMatches = presRels.match(/Id="rId(\d+)"/g);
  if (rIdMatches) {
    rIdMatches.forEach(m => {
      const id = parseInt(m.match(/(\d+)/)[1]);
      if (id > maxRId) maxRId = id;
    });
  }
  
  let maxMediaId = 0;
  const baseFiles = Object.keys(baseZip.files);
  baseFiles.forEach(f => {
    const m = f.match(/image-(\d+)-(\d+)/);
    if (m) {
      const mid = parseInt(m[2]);
      if (mid > maxMediaId) maxMediaId = mid;
    }
  });
  
  // Process each additional PPTX
  for (let z = 1; z < zips.length; z++) {
    const srcZip = zips[z];
    const srcFiles = Object.keys(srcZip.files);
    
    // Find slides in source
    const srcSlides = srcFiles.filter(f => /^ppt\/slides\/slide\d+\.xml$/.test(f)).sort();
    const srcSlideRels = srcFiles.filter(f => /^ppt\/slides\/_rels\/slide\d+\.xml\.rels$/.test(f)).sort();
    const srcMedia = srcFiles.filter(f => /^ppt\/media\//.test(f) && !f.endsWith('/'));
    const srcNotes = srcFiles.filter(f => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(f)).sort();
    const srcNotesRels = srcFiles.filter(f => /^ppt\/notesSlides\/_rels\/notesSlide\d+\.xml\.rels$/.test(f)).sort();
    
    const newSlidesCount = srcSlides.length;
    const slideOffset = baseSlideCount;
    const mediaOffset = maxMediaId;
    
    // Copy media files with new numbering
    for (const mediaFile of srcMedia) {
      const content = await srcZip.file(mediaFile).async('uint8array');
      const newName = mediaFile.replace(/image-\d+-(\d+)/, (match, num) => {
        return 'image-' + (z + 1) + '-' + (parseInt(num) + mediaOffset);
      });
      baseZip.file(newName, content);
    }
    
    // Copy and renumber slides
    for (let i = 0; i < srcSlides.length; i++) {
      const newSlideNum = slideOffset + i + 1;
      let slideContent = await srcZip.file(srcSlides[i]).async('string');
      
      // Update media references in slide
      srcMedia.forEach((mediaFile, mi) => {
        const oldName = path.basename(mediaFile);
        const oldNum = oldName.match(/image-\d+-(\d+)/);
        if (oldNum) {
          const newNum = parseInt(oldNum[1]) + mediaOffset;
          const newName = oldName.replace(/image-\d+-\d+/, 'image-' + (z + 1) + '-' + newNum);
          slideContent = slideContent.replace(new RegExp(oldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), newName);
        }
      });
      
      baseZip.file('ppt/slides/slide' + newSlideNum + '.xml', slideContent);
      
      // Copy and update slide rels
      if (srcSlideRels[i]) {
        let relsContent = await srcZip.file(srcSlideRels[i]).async('string');
        // Update media references
        srcMedia.forEach((mediaFile, mi) => {
          const oldName = path.basename(mediaFile);
          const oldNum = oldName.match(/image-\d+-(\d+)/);
          if (oldNum) {
            const newNum = parseInt(oldNum[1]) + mediaOffset;
            const newName = oldName.replace(/image-\d+-\d+/, 'image-' + (z + 1) + '-' + newNum);
            relsContent = relsContent.replace(new RegExp(oldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), newName);
          }
        });
        baseZip.file('ppt/slides/_rels/slide' + newSlideNum + '.xml.rels', relsContent);
      }
      
      // Copy notes if exist
      if (srcNotes[i]) {
        let notesContent = await srcZip.file(srcNotes[i]).async('string');
        baseZip.file('ppt/notesSlides/notesSlide' + newSlideNum + '.xml', notesContent);
        if (srcNotesRels[i]) {
          let notesRels = await srcZip.file(srcNotesRels[i]).async('string');
          baseZip.file('ppt/notesSlides/_rels/notesSlide' + newSlideNum + '.xml.rels', notesRels);
        }
      }
      
      maxSlideId++;
      maxRId++;
      
      // Add slide to presentation.xml
      const slideIdHex = maxSlideId.toString(16).toUpperCase();
      presXml = presXml.replace(
        '</p:sldIdLst>',
        '    <p:sldId id="' + maxSlideId + '" r:id="rId' + maxRId + '"/>\n  </p:sldIdLst>'
      );
      
      // Add to presentation.xml.rels
      presRels = presRels.replace(
        '</Relationships>',
        '  <Relationship Id="rId' + maxRId + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide' + newSlideNum + '.xml"/>\n</Relationships>'
      );
      
      // Add to [Content_Types].xml
      if (!contentTypes.includes('PartName="/ppt/slides/slide' + newSlideNum + '.xml"')) {
        contentTypes = contentTypes.replace(
          '</Types>',
          '  <Override PartName="/ppt/slides/slide' + newSlideNum + '.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>\n</Types>'
        );
      }
    }
    
    baseSlideCount += newSlidesCount;
    maxMediaId += srcMedia.length;
  }
  
  // Update base files
  baseZip.file('ppt/presentation.xml', presXml);
  baseZip.file('ppt/_rels/presentation.xml.rels', presRels);
  baseZip.file('[Content_Types].xml', contentTypes);
  
  // Generate output
  const output = await baseZip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  fs.writeFileSync(outputPath, output);
  return outputPath;
}

// Export for use as module
module.exports = { mergePptx };

// CLI mode
if (require.main === module) {
  const args = process.argv.slice(2);
  const outputIdx = args.indexOf('--output');
  const outputPath = outputIdx >= 0 ? args[outputIdx + 1] : 'merged.pptx';
  const inputs = args.filter((a, i) => i !== outputIdx && i !== outputIdx + 1);
  
  mergePptx(inputs, outputPath)
    .then(() => console.log('Merged ' + inputs.length + ' files -> ' + outputPath))
    .catch(err => { console.error('Merge failed:', err.message); process.exit(1); });
}
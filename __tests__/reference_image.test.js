import {imageSourceCrop} from '../reference_image.js';
test('a reviewed crop uses the exact native source rectangle at full resolution',()=>{
  expect(imageSourceCrop({rect:[500,700,350,400],sourceSize:[3000,4500]},3000,4500)).toEqual([500,700,350,400]);
});
test('a thumbnail crop uses proportional coordinates, and never exceeds the image',()=>{
  expect(imageSourceCrop({rect:[500,700,350,400],sourceSize:[3000,4500]},600,900)).toEqual([100,140,70,80]);
  expect(imageSourceCrop({rect:[2900,4400,100,100],sourceSize:[3000,4500]},601,901)).toEqual([581,881,20,20]);
});

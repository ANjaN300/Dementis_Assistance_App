from ultralytics import YOLO

model = YOLO("yolov8m.pt")

metrics = model.val(data="coco128.yaml")

print("Precision:", metrics.box.mp)
print("Recall:", metrics.box.mr)
print("mAP:", metrics.box.map50)
#!/usr/bin/env python3
"""
Landslide Prediction Machine Learning Training Script
Combines pre-landslide (2019-2022) and post-landslide (2023-2025) data
"""

import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.model_selection import train_test_split, cross_val_score, GridSearchCV
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.svm import SVC
from sklearn.linear_model import LogisticRegression
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score, roc_auc_score, roc_curve
from sklearn.pipeline import Pipeline
import warnings
warnings.filterwarnings('ignore')

class LandslideMLTrainer:
    def __init__(self):
        self.scaler = StandardScaler()
        self.label_encoder = LabelEncoder()
        self.models = {}
        self.results = {}
        
    def load_and_combine_data(self):
        """Load and combine both datasets with proper labeling"""
        print("Loading datasets...")
        
        # Load datasets
        df_pre = pd.read_csv('Landslide_ML_Dataset_With_Indices (1).csv')  # Pre-landslide (2019-2022)
        df_post = pd.read_csv('Wayanad_Landslide_ML_2023_2025 (1).csv')   # Post-landslide (2023-2025)
        
        print(f"Pre-landslide dataset shape: {df_pre.shape}")
        print(f"Post-landslide dataset shape: {df_post.shape}")
        
        # Add landslide labels
        df_pre['landslide_occurred'] = 0  # No landslide occurred
        df_post['landslide_occurred'] = 1  # Landslide occurred
        
        # Select common features for both datasets
        common_features = ['BSI', 'NDVI', 'NDWI', 'aspect', 'elevation', 'landcover', 'rainfall', 'slope']
        
        # Prepare pre-landslide data
        df_pre_clean = df_pre[common_features + ['landslide_occurred', 'year']].copy()
        
        # Prepare post-landslide data (use non-normalized features)
        df_post_clean = df_post[common_features + ['landslide_occurred', 'year']].copy()
        
        # Combine datasets
        self.combined_data = pd.concat([df_pre_clean, df_post_clean], ignore_index=True)
        
        print(f"Combined dataset shape: {self.combined_data.shape}")
        print(f"Landslide distribution: {self.combined_data['landslide_occurred'].value_counts()}")
        
        return self.combined_data
    
    def explore_data(self):
        """Explore the combined dataset"""
        print("\n=== DATA EXPLORATION ===")
        
        # Basic statistics
        print("\nDataset Info:")
        print(self.combined_data.info())
        
        print("\nBasic Statistics:")
        print(self.combined_data.describe())
        
        # Year distribution
        print("\nYear Distribution:")
        print(self.combined_data['year'].value_counts().sort_index())
        
        # Landslide distribution by year
        print("\nLandslide Distribution by Year:")
        landslide_by_year = self.combined_data.groupby('year')['landslide_occurred'].agg(['count', 'sum', 'mean'])
        landslide_by_year.columns = ['Total_Samples', 'Landslide_Count', 'Landslide_Rate']
        print(landslide_by_year)
        
        # Correlation analysis
        plt.figure(figsize=(12, 10))
        correlation_matrix = self.combined_data[['BSI', 'NDVI', 'NDWI', 'aspect', 'elevation', 'landcover', 'rainfall', 'slope', 'landslide_occurred']].corr()
        sns.heatmap(correlation_matrix, annot=True, cmap='coolwarm', center=0, fmt='.2f')
        plt.title('Feature Correlation Matrix')
        plt.tight_layout()
        plt.savefig('correlation_matrix.png', dpi=300, bbox_inches='tight')
        plt.show()
        
        # Feature distributions
        fig, axes = plt.subplots(3, 3, figsize=(15, 12))
        features = ['BSI', 'NDVI', 'NDWI', 'aspect', 'elevation', 'landcover', 'rainfall', 'slope']
        
        for i, feature in enumerate(features):
            row, col = i // 3, i % 3
            axes[row, col].hist(self.combined_data[feature], bins=50, alpha=0.7, edgecolor='black')
            axes[row, col].set_title(f'{feature} Distribution')
            axes[row, col].set_xlabel(feature)
            axes[row, col].set_ylabel('Frequency')
        
        plt.tight_layout()
        plt.savefig('feature_distributions.png', dpi=300, bbox_inches='tight')
        plt.show()
        
    def prepare_features(self):
        """Prepare features for machine learning"""
        print("\n=== FEATURE PREPARATION ===")
        
        # Select features
        feature_columns = ['BSI', 'NDVI', 'NDWI', 'aspect', 'elevation', 'landcover', 'rainfall', 'slope']
        self.X = self.combined_data[feature_columns]
        self.y = self.combined_data['landslide_occurred']
        
        print(f"Feature matrix shape: {self.X.shape}")
        print(f"Target vector shape: {self.y.shape}")
        
        # Check for missing values
        print(f"Missing values in features: {self.X.isnull().sum().sum()}")
        
        # Split the data
        self.X_train, self.X_test, self.y_train, self.y_test = train_test_split(
            self.X, self.y, test_size=0.2, random_state=42, stratify=self.y
        )
        
        print(f"Training set: {self.X_train.shape[0]} samples")
        print(f"Test set: {self.X_test.shape[0]} samples")
        
        # Scale features
        self.X_train_scaled = self.scaler.fit_transform(self.X_train)
        self.X_test_scaled = self.scaler.transform(self.X_test)
        
        return self.X_train_scaled, self.X_test_scaled, self.y_train, self.y_test
    
    def train_models(self):
        """Train multiple machine learning models"""
        print("\n=== MODEL TRAINING ===")
        
        # Define models
        models = {
            'Random Forest': RandomForestClassifier(n_estimators=100, random_state=42),
            'Gradient Boosting': GradientBoostingClassifier(n_estimators=100, random_state=42),
            'SVM': SVC(probability=True, random_state=42),
            'Logistic Regression': LogisticRegression(random_state=42, max_iter=1000),
            'Neural Network': MLPClassifier(hidden_layer_sizes=(100, 50), random_state=42, max_iter=1000)
        }
        
        # Train and evaluate models
        for name, model in models.items():
            print(f"\nTraining {name}...")
            
            # Train model
            model.fit(self.X_train_scaled, self.y_train)
            
            # Make predictions
            y_pred = model.predict(self.X_test_scaled)
            y_pred_proba = model.predict_proba(self.X_test_scaled)[:, 1] if hasattr(model, 'predict_proba') else None
            
            # Calculate metrics
            accuracy = accuracy_score(self.y_test, y_pred)
            auc_score = roc_auc_score(self.y_test, y_pred_proba) if y_pred_proba is not None else None
            
            # Cross-validation
            cv_scores = cross_val_score(model, self.X_train_scaled, self.y_train, cv=5, scoring='accuracy')
            
            # Store results
            self.models[name] = model
            self.results[name] = {
                'accuracy': accuracy,
                'auc_score': auc_score,
                'cv_mean': cv_scores.mean(),
                'cv_std': cv_scores.std(),
                'predictions': y_pred,
                'probabilities': y_pred_proba
            }
            
            print(f"Accuracy: {accuracy:.4f}")
            print(f"AUC Score: {auc_score:.4f}" if auc_score else "AUC Score: N/A")
            print(f"CV Score: {cv_scores.mean():.4f} (+/- {cv_scores.std() * 2:.4f})")
    
    def hyperparameter_tuning(self):
        """Perform hyperparameter tuning for best models"""
        print("\n=== HYPERPARAMETER TUNING ===")
        
        # Random Forest tuning
        print("Tuning Random Forest...")
        rf_param_grid = {
            'n_estimators': [50, 100, 200],
            'max_depth': [None, 10, 20, 30],
            'min_samples_split': [2, 5, 10],
            'min_samples_leaf': [1, 2, 4]
        }
        
        rf_grid = GridSearchCV(
            RandomForestClassifier(random_state=42),
            rf_param_grid,
            cv=3,
            scoring='accuracy',
            n_jobs=-1
        )
        rf_grid.fit(self.X_train_scaled, self.y_train)
        
        print(f"Best RF parameters: {rf_grid.best_params_}")
        print(f"Best RF score: {rf_grid.best_score_:.4f}")
        
        # Update best Random Forest model
        self.models['Random Forest (Tuned)'] = rf_grid.best_estimator_
        
        # Gradient Boosting tuning
        print("\nTuning Gradient Boosting...")
        gb_param_grid = {
            'n_estimators': [50, 100, 200],
            'learning_rate': [0.01, 0.1, 0.2],
            'max_depth': [3, 5, 7],
            'subsample': [0.8, 0.9, 1.0]
        }
        
        gb_grid = GridSearchCV(
            GradientBoostingClassifier(random_state=42),
            gb_param_grid,
            cv=3,
            scoring='accuracy',
            n_jobs=-1
        )
        gb_grid.fit(self.X_train_scaled, self.y_train)
        
        print(f"Best GB parameters: {gb_grid.best_params_}")
        print(f"Best GB score: {gb_grid.best_score_:.4f}")
        
        # Update best Gradient Boosting model
        self.models['Gradient Boosting (Tuned)'] = gb_grid.best_estimator_
    
    def evaluate_models(self):
        """Evaluate all models and create visualizations"""
        print("\n=== MODEL EVALUATION ===")
        
        # Create evaluation plots
        fig, axes = plt.subplots(2, 2, figsize=(15, 12))
        
        # Model comparison
        model_names = list(self.results.keys())
        accuracies = [self.results[name]['accuracy'] for name in model_names]
        auc_scores = [self.results[name]['auc_score'] for name in model_names if self.results[name]['auc_score'] is not None]
        
        axes[0, 0].bar(model_names, accuracies, color='skyblue', alpha=0.7)
        axes[0, 0].set_title('Model Accuracy Comparison')
        axes[0, 0].set_ylabel('Accuracy')
        axes[0, 0].tick_params(axis='x', rotation=45)
        
        # ROC Curves
        for name in model_names:
            if self.results[name]['probabilities'] is not None:
                fpr, tpr, _ = roc_curve(self.y_test, self.results[name]['probabilities'])
                auc = self.results[name]['auc_score']
                axes[0, 1].plot(fpr, tpr, label=f'{name} (AUC = {auc:.3f})')
        
        axes[0, 1].plot([0, 1], [0, 1], 'k--', label='Random')
        axes[0, 1].set_xlabel('False Positive Rate')
        axes[0, 1].set_ylabel('True Positive Rate')
        axes[0, 1].set_title('ROC Curves')
        axes[0, 1].legend()
        
        # Feature importance (for tree-based models)
        if 'Random Forest' in self.models:
            rf_model = self.models['Random Forest']
            feature_importance = rf_model.feature_importances_
            feature_names = ['BSI', 'NDVI', 'NDWI', 'aspect', 'elevation', 'landcover', 'rainfall', 'slope']
            
            axes[1, 0].barh(feature_names, feature_importance, color='lightgreen', alpha=0.7)
            axes[1, 0].set_title('Random Forest Feature Importance')
            axes[1, 0].set_xlabel('Importance')
        
        # Confusion Matrix for best model
        best_model_name = max(self.results.keys(), key=lambda x: self.results[x]['accuracy'])
        best_predictions = self.results[best_model_name]['predictions']
        
        cm = confusion_matrix(self.y_test, best_predictions)
        sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', ax=axes[1, 1])
        axes[1, 1].set_title(f'Confusion Matrix - {best_model_name}')
        axes[1, 1].set_xlabel('Predicted')
        axes[1, 1].set_ylabel('Actual')
        
        plt.tight_layout()
        plt.savefig('model_evaluation.png', dpi=300, bbox_inches='tight')
        plt.show()
        
        # Print detailed results
        print("\nDetailed Model Results:")
        print("=" * 80)
        for name, results in self.results.items():
            print(f"\n{name}:")
            print(f"  Accuracy: {results['accuracy']:.4f}")
            print(f"  AUC Score: {results['auc_score']:.4f}" if results['auc_score'] else "  AUC Score: N/A")
            print(f"  CV Score: {results['cv_mean']:.4f} (+/- {results['cv_std'] * 2:.4f})")
        
        # Classification report for best model
        print(f"\nClassification Report for Best Model ({best_model_name}):")
        print(classification_report(self.y_test, best_predictions))
    
    def predict_new_data(self, new_data):
        """Make predictions on new data"""
        if hasattr(self, 'scaler') and hasattr(self, 'models'):
            # Scale the new data
            new_data_scaled = self.scaler.transform(new_data)
            
            # Get predictions from all models
            predictions = {}
            for name, model in self.models.items():
                pred = model.predict(new_data_scaled)
                pred_proba = model.predict_proba(new_data_scaled)[:, 1] if hasattr(model, 'predict_proba') else None
                predictions[name] = {'prediction': pred, 'probability': pred_proba}
            
            return predictions
        else:
            print("Models not trained yet. Please run train_models() first.")
            return None
    
    def save_models(self):
        """Save trained models"""
        import joblib
        
        # Save scaler
        joblib.dump(self.scaler, 'scaler.pkl')
        
        # Save models
        for name, model in self.models.items():
            filename = f'model_{name.lower().replace(" ", "_").replace("(", "").replace(")", "")}.pkl'
            joblib.dump(model, filename)
        
        print("Models saved successfully!")

def main():
    """Main execution function"""
    print("=== LANDSLIDE PREDICTION MACHINE LEARNING TRAINING ===")
    print("Combining pre-landslide (2019-2022) and post-landslide (2023-2025) data")
    
    # Initialize trainer
    trainer = LandslideMLTrainer()
    
    # Load and combine data
    trainer.load_and_combine_data()
    
    # Explore data
    trainer.explore_data()
    
    # Prepare features
    trainer.prepare_features()
    
    # Train models
    trainer.train_models()
    
    # Hyperparameter tuning
    trainer.hyperparameter_tuning()
    
    # Evaluate models
    trainer.evaluate_models()
    
    # Save models
    trainer.save_models()
    
    print("\n=== TRAINING COMPLETED ===")
    print("Models trained and saved successfully!")
    print("Check the generated plots for detailed analysis.")

if __name__ == "__main__":
    main()

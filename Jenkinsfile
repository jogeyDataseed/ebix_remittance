pipeline {
    agent {
        node { label 'master' }
    }
    environment {
        GIT_CREDENTIALS = credentials('GIT_CREDENTIALS')
        AWS_CREDENTIALS = credentials('AWS_PROD_FOREX_CREDENTIALS')
        AWS_DEFAULT_REGION = 'ap-south-1'
    }
    tools {
        nodejs "Node 16.17.0"
    }
    parameters {
        booleanParam(name: 'CI', defaultValue: false, description:'select true to build and push image to ECR')
        booleanParam(name: 'CD', defaultValue: false, description: 'select true to deploy the latest image')
        choice(name: 'ENV', choices: ['production'], description: '')
        string(name: 'BRANCH', defaultValue: '')
        choice(name: 'AWS_ECR_ID', choices: ['027453280718'], description: '')
        string(name: 'REPO', defaultValue: 'nium-forex-agent-portal-backend.git')
        string(name: 'APP_NAME', defaultValue: 'nium-forex-agent-portal-backend')
        string(defaultValue: '', description: '', name: 'DEPLOYMENT_TASK_LINK', trim: true)
        booleanParam(name: 'SONAR', defaultValue: false)
    }
    stages {
        stage("Running CI") {
            when {
                expression { params.CI == true }
            }
            stages {
                stage('Sonar Run Analysis') {
                    when {
                        expression { params.SONAR == true }
                    }
                    steps {
                        sh "echo Sonar Scanning"
                        sh 'npm install sonarqube-scanner'
                        sh 'npm run analyse -- -Dproject.settings=./sonar-project.global.properties'
                    }
                }
                
                stage('Docker Image Creation') {
                    steps {
                        echo "======== DEPLOYMENT_TASK_LINK  : ${DEPLOYMENT_TASK_LINK}"
                        sh "echo ${BUILD_NUMBER}"
                        sh "docker --version"
                        sh "docker build --no-cache -t ${APP_NAME}:latest ."
                        sh "docker tag ${APP_NAME}:latest ${AWS_ECR_ID}.dkr.ecr.ap-south-1.amazonaws.com/${APP_NAME}:${ENV}-${BUILD_NUMBER}"
                        sh "eval \$(aws ecr get-login --no-include-email --region ap-south-1)"
                        sh "docker push ${AWS_ECR_ID}.dkr.ecr.ap-south-1.amazonaws.com/${APP_NAME}:${ENV}-${BUILD_NUMBER}"    
                    }
                }
            }
        }

        stage('Deploy') {
            when {
                expression { params.CD == true }
            }
            steps {
                script {
                    TAG = sh(returnStdout: true, script: "aws ecr describe-images --repository-name ${APP_NAME} --query 'sort_by(imageDetails,& imagePushedAt)[-1].imageTags[0]'").trim()
                }
                echo "Deployment starting :: Image TAG: ${TAG}"
                sh "ansible-playbook ./ansible/deploy-script.yaml --extra-vars 'env=${ENV} AWS_ECR_ID=${AWS_ECR_ID} RELEASE_TAG=${TAG}'"
            }
        }
    }
}
